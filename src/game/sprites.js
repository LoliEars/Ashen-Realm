// Procedural pixel art, version 2.
// Shapes are painted into a small colour grid, then an automatic pass adds top-left lighting, bottom-right shading,
// coloured outlines and eye highlights. Everything is rendered at an integer scale so pixels stay crisp.
import { item, CLASSES, TIER_COLORS, PET_SPECIES, SKINS, UNIQUES, DUNGEONS, REGIONS } from './data.js';

export const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; };
export const rng = (seed) => { let s = (seed >>> 0) || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
export const SC = 3; // art pixel scale (16px art = 48px on screen)

/* ---------- colour helpers ---------- */
const rgb = (h) => { if (h.length === 4) h = `#${h[1]}${h[1]}${h[2]}${h[2]}${h[3]}${h[3]}`; const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mixc = (a, b, t) => [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
const lighten = (c, t) => mixc(c, [255, 248, 232], t);
const darken = (c, t) => mixc(c, [14, 10, 30], t);
const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
const css = (c) => (typeof c === 'string' ? c : `rgb(${c[0]},${c[1]},${c[2]})`);
const jitter = (c, r, amt) => { const v = (r() - 0.5) * amt; return v > 0 ? lighten(c, v) : darken(c, -v); };

function canvas(w, h, scale, draw) {
  const c = document.createElement('canvas');
  c.width = w * scale; c.height = h * scale;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  draw((px, py, col) => { x.fillStyle = col; x.fillRect(px * scale, py * scale, scale, scale); }, x);
  return c;
}
const cache = new Map();
const memo = (key, fn) => { if (!cache.has(key)) cache.set(key, fn()); return cache.get(key); };

/* ---------- pixel grid with drawing primitives ---------- */
class Grid {
  constructor(w, h) { this.w = w; this.h = h; this.a = new Array(w * h).fill(null); this.top = []; this.under = []; }
  in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  get(x, y) { return this.in(x, y) ? this.a[y * this.w + x] : null; }
  set(x, y, c) { x = Math.round(x); y = Math.round(y); if (this.in(x, y)) this.a[y * this.w + x] = c; }
  ell(cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1) this.set(x, y, c);
    }
  }
  rect(x, y, w, h, c) { for (let j = Math.round(y); j < Math.round(y + h); j++) for (let i = Math.round(x); i < Math.round(x + w); i++) this.set(i, j, c); }
  line(x0, y0, x1, y1, c, t = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 1.5)); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; this.set(x, y, c); if (t > 1) this.set(x + 1, y, c); } }
  tri(ax, ay, bx, by, cx, cy, c) {
    const minx = Math.floor(Math.min(ax, bx, cx)), maxx = Math.ceil(Math.max(ax, bx, cx)), miny = Math.floor(Math.min(ay, by, cy)), maxy = Math.ceil(Math.max(ay, by, cy));
    const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (!d) return;
    for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) {
      const px = x + 0.5, py = y + 0.5, l1 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / d, l2 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / d;
      if (l1 >= 0 && l2 >= 0 && l1 + l2 <= 1) this.set(x, y, c);
    }
  }
  eye(x, y, c, big = false) { const x0 = Math.round(x), y0 = Math.round(y); this.top.push([x0, y0, c]); if (big) this.top.push([x0 + 1, y0, c], [x0, y0 + 1, c], [x0 + 1, y0 + 1, c]); }
}

/** Lighting, shading and outline pass. Returns a flat colour array. */
function finish(g, o = {}) {
  const { w, h } = g, out = new Array(w * h).fill(null);
  let y0 = h, y1 = 0; g.a.forEach((c, i) => { if (c) { const y = Math.floor(i / w); if (y < y0) y0 = y; if (y > y1) y1 = y; } });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = g.get(x, y); if (!c) continue; let r = c;
    if (!o.flat) {
      const t = (y - y0) / Math.max(1, y1 - y0); if (t > 0.55) r = darken(r, (t - 0.55) * 0.5);
      if (!g.get(x, y - 1) || !g.get(x - 1, y)) r = lighten(r, 0.2);
      if (!g.get(x, y + 1) || !g.get(x + 1, y)) r = darken(r, 0.3);
    }
    out[y * w + x] = r;
  }
  if (o.outline !== false) {
    const add = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (out[y * w + x]) continue; let best = null;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const n = out[ny * w + nx]; if (n && (!best || lum(n) < lum(best))) best = n; }
      if (best) add.push([y * w + x, o.softOutline ? darken(best, 0.72) : [Math.round(best[0] * 0.14 + 10), Math.round(best[1] * 0.12 + 7), Math.round(best[2] * 0.16 + 14)]]);
    }
    add.forEach(([i, c]) => { out[i] = c; });
  }
  g.under.forEach(([x, y, c]) => { if (g.in(x, y) && !out[y * w + x]) out[y * w + x] = c; });
  g.top.forEach(([x, y, c]) => { if (g.in(x, y)) out[y * w + x] = c; });
  return out;
}
const paint = (w, h, out, scale = SC) => canvas(w, h, scale, (px) => { for (let i = 0; i < out.length; i++) if (out[i]) px(i % w, Math.floor(i / w), css(out[i])); });

/* ---------- monster archetypes (designed on a 16-unit grid and scaled by S/16) ---------- */
function palette(def, o) {
  const b = rgb(def.pal[0]), d = rgb(def.pal[1]);
  return { b, d, l: lighten(b, 0.35), a: mixc(b, [255, 214, 120], 0.55), e: o.eye || (o.dark ? [255, 110, 170] : lum(b) > 150 ? [34, 22, 44] : [255, 244, 176]) };
}
const eyes = (g, S, P, pts) => { const big = S >= 24; for (const [x, y] of pts) g.eye(x * (S / 16), y * (S / 16), P.e, big); };

const ARCH = {
  /** Deep-sea fish: o.lure (a glowing lure on a stalk), o.teeth (a fanged gape), o.long (an eel), o.tall (a hatchet-shaped body), o.legs (fin-stilts). */
  fish(g, S, P, o) {
    const f = S / 16, q = o.fr ? 1 : 0, cy = 8.5;
    if (o.legs) { for (const lx of [5, 8, 11]) g.line(lx * f, 10 * f, (lx + (lx - 8) * 0.3) * f, 15.5 * f, P.l); }
    if (o.long) { for (let k = 0; k < 6; k++) g.ell((3 + k * 2.2) * f, (cy + Math.sin(k * 1.1 + q * 1.5) * 1.2) * f, 2.2 * f, (2 - k * 0.15) * f, k % 2 ? P.d : P.b); g.tri(14.6 * f, (cy - 1.8) * f, 14.6 * f, (cy + 1.8) * f, 16 * f, cy * f, P.l); }
    else { const ry = o.tall ? 4.2 : 3; g.tri(12 * f, cy * f, 15.6 * f, (cy - 2.6 + q) * f, 15.6 * f, (cy + 2.6 - q) * f, P.d); g.ell(7.6 * f, cy * f, 5.4 * f, ry * f, P.b); g.ell(7.2 * f, (cy - ry * 0.35) * f, 4 * f, ry * 0.45 * f, P.l); g.tri(6 * f, (cy - ry + 0.4) * f, 9.4 * f, (cy - ry + 0.4) * f, 7.6 * f, (cy - ry - 1.6) * f, P.d); }
    if (o.teeth) { g.ell(3 * f, (cy + 0.8) * f, 2 * f, (1.2 + q * 0.5) * f, [20, 10, 20]); for (const tx of [2.2, 3.2, 4.2]) g.set(tx * f, (cy + 0.2) * f, [240, 240, 232]); }
    if (o.lure) { g.line(5 * f, (cy - 2.6) * f, 2.4 * f, (cy - 5.6) * f, P.d); g.ell(2 * f, (cy - 6) * f, 1.3 * f, 1.3 * f, o.lure); g.set(1.7 * f, (cy - 6.3) * f, [255, 255, 255]); }
    eyes(g, S, P, [[o.long ? 2.6 : 4.4, cy - 0.8]]);
  },
  /** A bell-shaped jelly with trailing tentacles. */
  jelly(g, S, P, o) { const f = S / 16, q = o.fr ? 1 : 0; for (let k = 0; k < 5; k++) g.line((4 + k * 2) * f, 9 * f, (4 + k * 2 + Math.sin(k + q * 2) * 1.2) * f, (14.5 + (k % 2)) * f, P.l); g.ell(8 * f, (7.5 - q * 0.4) * f, 5.6 * f, (4.6 + q * 0.4) * f, P.b); g.ell(8 * f, 6.4 * f, 3.6 * f, 2.6 * f, P.l); g.rect(2.6 * f, 8.6 * f, 10.8 * f, 1 * f, P.d); },
  /** An armoured, many-legged isopod. */
  isopod(g, S, P, o) { const f = S / 16, q = o.fr ? 1 : 0; for (let k = 0; k < 4; k++) for (const s of [-1, 1]) g.line((5 + k * 2) * f, 10 * f, (5 + k * 2 + s * 0.6) * f, (12.4 + ((k + q) % 2)) * f, P.d); g.ell(8 * f, 8.6 * f, 6.4 * f, 3.8 * f, P.d); for (let k = 0; k < 5; k++) g.ell((4 + k * 2) * f, 8.2 * f, 1.3 * f, 3.2 * f, k % 2 ? P.b : P.l); g.line(2 * f, 7 * f, 0.6 * f, 4.6 * f, P.d); g.line(2 * f, 8 * f, 0.4 * f, 6.8 * f, P.d); eyes(g, S, P, [[2.6, 7.6]]); },
  blob(g, S, P, o) { const f = S / 16, q = o.fr ? 1 : 0; g.ell(8 * f, (10.5 + q * 0.5) * f, (6.2 + q * 0.7) * f, (4.6 - q * 0.6) * f, P.b); g.ell(8 * f, (7.8 + q * 0.8) * f, (4.8 + q * 0.5) * f, (4.4 - q * 0.7) * f, P.b); g.ell(8 * f, 12.4 * f, 6 * f, 2.2 * f, P.d); g.eye(5.5 * f, 5.5 * f, [255, 255, 255], S >= 24); eyes(g, S, P, [[6, 8.5], [10, 8.5]]); },
  crab(g, S, P, o) {
    const f = S / 16; g.ell(8 * f, 9.5 * f, 5.4 * f, 3.4 * f, P.b); g.ell(2.6 * f, 6.5 * f, 2.3 * f, 2.1 * f, P.b); g.ell(13.4 * f, 6.5 * f, 2.3 * f, 2.1 * f, P.b);
    g.set(2.6 * f, 4.2 * f, null); g.set(13.4 * f, 4.2 * f, null); for (let i = 0; i < 3; i++) { const k = o.fr ? (i % 2 ? 0.8 : -0.6) : 0; g.line(4 * f, (10 + i) * f, (1 + i) * f, (13.5 + i * 0.3 + k) * f, P.d); g.line(12 * f, (10 + i) * f, (15 - i) * f, (13.5 + i * 0.3 - k) * f, P.d); } if (o.fr) { g.set(2.6 * f, 3.4 * f, null); g.set(13.4 * f, 3.4 * f, null); }
    g.line(6 * f, 6.5 * f, 6 * f, 5 * f, P.d); g.line(10 * f, 6.5 * f, 10 * f, 5 * f, P.d); eyes(g, S, P, [[6, 4.6], [10, 4.6]]);
  },
  squirrel(g, S, P, o) { // a squirrel with a huge bushy tail; armored ones wear grey plates and a helmet
    const f = S / 16, fur = P.b, light = lighten(P.b, 0.3);
    const tf = o.fr ? 0.8 : 0; g.ell((12 + tf * 0.4) * f, (6.6 - tf) * f, 3.4 * f, 5.2 * f, fur); g.ell((12.4 + tf * 0.6) * f, (4.2 - tf) * f, 2.6 * f, 2.6 * f, fur); g.ell(11.6 * f, 7 * f, 1.6 * f, 3.4 * f, light);
    g.ell(6.6 * f, 10.4 * f, 3.6 * f, 3.6 * f, fur); g.ell(6.2 * f, 11.2 * f, 2 * f, 2.2 * f, light); g.ell(5.6 * f, 5.8 * f, 3 * f, 2.8 * f, fur);
    g.tri(3.6 * f, 4.2 * f, 4.8 * f, 1 * f, 5.6 * f, 3.8 * f, fur); g.tri(6 * f, 3.8 * f, 7.4 * f, 1 * f, 7.8 * f, 4 * f, fur); g.rect((4 - tf * 0.6) * f, 13.2 * f, 1.8 * f, 1.6 * f, darken(fur, 0.3)); g.rect((7.4 + tf * 0.6) * f, (13.2 - tf * 0.6) * f, 1.8 * f, 1.6 * f, darken(fur, 0.3));
    g.ell(3.2 * f, 6.6 * f, 1 * f, 0.8 * f, [40, 24, 20]);
    if (o.armor) { g.rect(3.4 * f, 8.6 * f, 6.4 * f, 3.6 * f, [150, 154, 168]); g.rect(3.4 * f, 9.8 * f, 6.4 * f, 0.6 * f, [100, 104, 118]); g.ell(5.6 * f, 4.4 * f, 3.2 * f, 1.8 * f, [150, 154, 168]); g.ell(10.6 * f, 10.6 * f, 1.6 * f, 1.4 * f, [120, 80, 40]); }
    eyes(g, S, P, [[4.8, 5.6], [6.8, 5.6]]);
  },
  butterfly(g, S, P, o) { // a tiny butterfly with two-tone wings
    const f = S / 16, cw = o.fr ? 0.45 : 1; for (const sx of [-1, 1]) { g.ell((8 + sx * 3.8 * cw) * f, 6 * f, 3.4 * cw * f + 0.5, 3.6 * f, P.b); g.ell((8 + sx * 3.2 * cw) * f, 11 * f, 2.6 * cw * f + 0.5, 2.6 * f, P.a); g.ell((8 + sx * 3.8 * cw) * f, 6 * f, 1.4 * cw * f, 1.4 * f, [255, 255, 255]); }
    g.rect(7.3 * f, 4 * f, 1.4 * f, 9 * f, [40, 30, 40]); g.line(7.6 * f, 4 * f, 6 * f, 1.4 * f, [40, 30, 40]); g.line(8.4 * f, 4 * f, 10 * f, 1.4 * f, [40, 30, 40]);
  },
  moth(g, S, P, o) { // a fuzzy moth: broad dusty wings with eye spots, furry body, feathery antennae
    const f = S / 16, wing = P.b, dark = darken(P.b, 0.35);
    const cw = o.fr ? 0.7 : 1, wy = o.fr ? -1 : 0; for (const sx of [-1, 1]) { g.ell((8 + sx * 4.4 * cw) * f, (6.4 + wy) * f, 4.4 * cw * f, 4 * f, wing); g.ell((8 + sx * 3.6 * cw) * f, (11 + wy * 0.5) * f, 3 * cw * f, 2.8 * f, dark); g.ell((8 + sx * 4.8 * cw) * f, (6 + wy) * f, 1.6 * f, 1.6 * f, [255, 240, 200]); g.ell((8 + sx * 4.8 * cw) * f, (6 + wy) * f, 0.8 * f, 0.8 * f, [60, 30, 70]); }
    g.ell(8 * f, 8.6 * f, 2 * f, 4.6 * f, P.a || lighten(wing, 0.5)); for (let y = 6; y < 13; y += 2) g.rect(6.4 * f, y * f, 3.2 * f, 0.6 * f, dark);
    g.ell(8 * f, 4 * f, 1.8 * f, 1.6 * f, lighten(wing, 0.35)); g.line(7.4 * f, 3 * f, 5 * f, 0.4 * f, dark, o.big ? 2 : 1); g.line(8.6 * f, 3 * f, 11 * f, 0.4 * f, dark, o.big ? 2 : 1);
    eyes(g, S, P, [[7.2, 4], [8.8, 4]]);
  },
  parrot(g, S, P, o) { // a bright parrot with a hooked beak and a long tail
    const f = S / 16; g.tri(7 * f, 10 * f, 9 * f, 10 * f, 8 * f, 15.5 * f, [60, 110, 230]); g.ell(8 * f, 8.6 * f, 3 * f, 3.6 * f, P.b); g.ell(8 * f, 5 * f, 2.6 * f, 2.5 * f, P.a);
    const wy = o.fr ? 6.2 : 8; g.ell(4.4 * f, wy * f, 2.6 * f, (o.fr ? 2 : 1.4) * f, [250, 210, 60]); g.ell(11.6 * f, wy * f, 2.6 * f, (o.fr ? 2 : 1.4) * f, [250, 210, 60]); g.ell(3.6 * f, (wy + 0.6) * f, 1.6 * f, 1 * f, [60, 110, 230]); g.ell(12.4 * f, (wy + 0.6) * f, 1.6 * f, 1 * f, [60, 110, 230]);
    g.tri(9.6 * f, 4.6 * f, 11.8 * f, 5.6 * f, 9.8 * f, 7 * f, [236, 220, 190]); g.set(11 * f, 6.4 * f, [40, 30, 30]); eyes(g, S, P, [[7.6, 4.6]]);
  },
  monkey(g, S, P) { // a brown cave monkey with a pale face, curled tail and big ears
    const f = S / 16, face = [224, 176, 128]; g.line(11 * f, 12 * f, 14.4 * f, 9 * f, P.b, 2); g.line(14.4 * f, 9 * f, 13.4 * f, 6.6 * f, P.b, 2);
    g.ell(8 * f, 10.4 * f, 3.6 * f, 3.4 * f, P.b); g.ell(8 * f, 11 * f, 2 * f, 2 * f, face); for (const x of [5.4, 10.6]) g.rect((x - 0.8) * f, 12.6 * f, 1.6 * f, 2.6 * f, P.b);
    g.ell(3.6 * f, 5.4 * f, 1.6 * f, 1.6 * f, P.b); g.ell(12.4 * f, 5.4 * f, 1.6 * f, 1.6 * f, P.b); g.ell(8 * f, 5.4 * f, 3.6 * f, 3.2 * f, P.b); g.ell(8 * f, 6.2 * f, 2.6 * f, 2.2 * f, face); g.rect(7 * f, 7.4 * f, 2 * f, 0.5 * f, [90, 50, 30]);
    eyes(g, S, P, [[6.8, 5.6], [9.2, 5.6]]);
  },
  flyer(g, S, P, o) {
    const f = S / 16, bat = o.wing === 'bat';
    for (const sx of [-1, 1]) {
      const x = (v) => (8 + sx * v) * f;
      const up = o.fr ? 1 : 0;
      if (bat) { g.tri(x(1.5), 6 * f, x(7.5 - up), (3 - up * 2.4) * f, x(6.5), (9 - up * 2.6) * f, P.d); g.tri(x(1.5), 6 * f, x(6.5), (9 - up * 2.6) * f, x(3.5), (10 - up * 2) * f, P.b); }
      else { g.ell(x(4.6 - up * 0.6), (6.6 - up * 2) * f, (3.6 - up * 0.6) * f, (1.7 + up * 0.6) * f, P.l); g.ell(x(4 - up * 0.4), (8.6 - up * 1.4) * f, (3 - up * 0.6) * f, 1.4 * f, P.b); }
    }
    g.ell(8 * f, 8.4 * f, 2.6 * f, 3.4 * f, P.b); g.ell(8 * f, 5 * f, 2.2 * f, 2.1 * f, P.b);
    if (o.stripes) for (const y of [8, 10]) g.rect(5.6 * f, y * f, 4.8 * f, 0.9 * f, P.d); else g.tri(7 * f, 5.4 * f, 9 * f, 5.4 * f, 8 * f, 7.2 * f, P.a);
    g.tri(7 * f, 11 * f, 9 * f, 11 * f, 8 * f, 14 * f, P.d); eyes(g, S, P, [[7, 4.6], [9, 4.6]]);
  },
  beast(g, S, P, o) {
    const f = S / 16; g.ell(7.5 * f, 9 * f, 5.6 * f, 3 * f, P.b); g.ell(12.8 * f, 6.8 * f, 2.8 * f, 2.3 * f, P.b); g.ell(14.7 * f, 8 * f, 1.5 * f, 1 * f, P.l);
    [3.6, 5.8, 9.4, 11.4].forEach((x, i) => { const k = o.fr ? (i % 2 ? 0.7 : -0.7) : 0; g.rect((x + k) * f, (11 - Math.abs(k) * 0.5) * f, 1.5 * f, 3.4 * f, P.d); });
    g.tri(11.6 * f, 5.4 * f, 12.6 * f, 2.8 * f, 13.4 * f, 5.2 * f, P.d); g.tri(13.4 * f, 5.4 * f, 14.4 * f, 3.2 * f, 15 * f, 5.8 * f, P.d);
    g.line(2.4 * f, 8 * f, 0.6 * f, 5 * f, P.d, 2); if (o.antlers) { g.line(12 * f, 4.6 * f, 10 * f, 0.8 * f, P.l); g.line(13.6 * f, 4.6 * f, 15 * f, 0.8 * f, P.l); }
    eyes(g, S, P, [[13.4, 6.4]]);
  },
  humanoid(g, S, P, o) {
    const f = S / 16, bw0 = o.bulk || 1, bw = 1 + (bw0 - 1) * 0.5, hs = 1 + (bw0 - 1) * 0.3, cx = 8 * f, sk = o.skin || (o.hat === 'skull' ? [236, 232, 216] : P.l), arm = darken(P.b, 0.2), tw = 3.3 * bw;
    if (o.wings) { g.ell(cx - 5.4 * f, 6.6 * f, 3.4 * f, 1.5 * f, P.d); g.ell(cx + 5.4 * f, 6.6 * f, 3.4 * f, 1.5 * f, P.d); g.ell(cx - 5 * f, 8.4 * f, 2.6 * f, 1.2 * f, P.b); g.ell(cx + 5 * f, 8.4 * f, 2.6 * f, 1.2 * f, P.b); }
    const st = o.fr ? 0.7 : 0; g.rect(cx - 2.3 * f * bw, (12 - st) * f, 2 * f * bw, 3 * f, P.d); g.rect(cx + 0.3 * f * bw, 12 * f, 2 * f * bw, (3 - st) * f, P.d);
    g.rect(cx - tw * f, 7.6 * f, tw * 2 * f, 4.8 * f, P.b); g.rect(cx - tw * f, 11 * f, tw * 2 * f, 1 * f, P.a);
    const sw = o.fr ? 0.6 : 0; g.rect(cx - (tw + 1.7) * f, (7.8 + sw) * f, 1.7 * f, 3.8 * f, arm); g.rect(cx + tw * f, (7.8 - sw) * f, 1.7 * f, 3.8 * f, arm); g.rect(cx - (tw + 1.7) * f, (11.4 + sw) * f, 1.7 * f, 1 * f, sk); g.rect(cx + tw * f, (11.4 - sw) * f, 1.7 * f, 1 * f, sk);
    g.ell(cx, 4.7 * f, 2.6 * f * hs, 2.6 * f * hs, sk);
    const hat = o.hat;
    if (hat === 'helm') { g.ell(cx, 4 * f, 3 * f * hs, 2.6 * f * hs, P.d); g.rect(cx - 2.6 * f * hs, 4.6 * f, 5.2 * f * hs, 1.1 * f, [20, 14, 30]); g.rect(cx - 0.5 * f, 1 * f, 1 * f, 1.6 * f, P.a); }
    else if (hat === 'horn') { g.ell(cx, 3.4 * f, 2.7 * f * hs, 1.8 * f, P.d); g.tri(cx - 3 * f * hs, 3.6 * f, cx - 2 * f, 3.6 * f, cx - 3.8 * f * hs, 0.4 * f, P.l); g.tri(cx + 3 * f * hs, 3.6 * f, cx + 2 * f, 3.6 * f, cx + 3.8 * f * hs, 0.4 * f, P.l); }
    else if (hat === 'hood') { g.ell(cx, 4.3 * f, 3.2 * f * hs, 3 * f * hs, P.d); g.ell(cx, 5.1 * f, 1.9 * f, 1.8 * f, sk); }
    else if (hat === 'halo') { g.ell(cx, 1.4 * f, 2.6 * f, 0.9 * f, P.a); g.ell(cx, 1.5 * f, 1.4 * f, 0.4 * f, null); }
    else if (hat === 'crown') { g.rect(cx - 2.4 * f, 2.2 * f, 4.8 * f, 1.1 * f, P.a); for (const dx of [-2.2, 0, 2.2]) g.tri(cx + (dx - 0.7) * f, 2.4 * f, cx + (dx + 0.7) * f, 2.4 * f, cx + dx * f, 0.2 * f, P.a); }
    else if (hat === 'bandana') { g.ell(cx, 3.6 * f, 2.8 * f * hs, 1.8 * f, P.a); g.rect(cx - 2.8 * f * hs, 3.6 * f, 5.6 * f * hs, 1 * f, P.a); g.tri(cx + 2.4 * f, 3.4 * f, cx + 4.4 * f, 2.6 * f, cx + 4 * f, 5 * f, P.a); g.set(cx - 1 * f, 2.8 * f, [255, 255, 255]); }
    else if (hat === 'tricorn') { g.tri(cx - 4.2 * f * hs, 3.6 * f, cx + 4.2 * f * hs, 3.6 * f, cx, 0.4 * f, [30, 24, 30]); g.rect(cx - 4 * f * hs, 3 * f, 8 * f * hs, 1.2 * f, [30, 24, 30]); g.rect(cx - 3.6 * f * hs, 3.4 * f, 7.2 * f * hs, 0.5 * f, [226, 190, 90]); g.ell(cx, 2 * f, 0.9 * f, 0.8 * f, [236, 232, 220]); }
    else if (hat === 'skull') { g.rect(cx - 1.8 * f, 3.6 * f, 1.4 * f, 1.4 * f, [30, 24, 36]); g.rect(cx + 0.4 * f, 3.6 * f, 1.4 * f, 1.4 * f, [30, 24, 36]); }
    if (o.crownToo) g.rect(cx - 2.4 * f, 2.2 * f, 4.8 * f, 1.1 * f, P.a);
    if (o.beard) { g.ell(cx, 6.6 * f, 2.2 * f * hs, 1.6 * f, [60, 34, 22]); g.rect(cx - 1 * f, 6.4 * f, 2 * f, 0.6 * f, [180, 60, 50]); }
    if (o.peg) g.rect(cx + 0.3 * f * bw + 0.5 * f, 12 * f, 0.9 * f, 3 * f, [150, 110, 70]);
    const w = o.weapon, hx = cx + (tw + 2.2) * f;
    if (w === 'club') { g.line(hx, 12 * f, hx + 0.6 * f, 4.5 * f, [110, 78, 44], 2); g.ell(hx + 0.6 * f, 4 * f, 1.6 * f, 1.8 * f, [128, 92, 54]); }
    else if (w === 'sword') { g.line(hx, 12 * f, hx, 2 * f, [214, 222, 236]); g.rect(hx - 1.4 * f, 10.6 * f, 3 * f, 0.9 * f, P.a); }
    else if (w === 'spear') { g.line(hx, 15 * f, hx, 2.5 * f, [130, 96, 58]); g.tri(hx - 1 * f, 3.4 * f, hx + 1 * f, 3.4 * f, hx, 0.4 * f, [214, 222, 236]); }
    else if (w === 'cutlass') { for (let k = 0; k < 8; k++) g.set(hx + Math.sin(k * 0.22) * 1.4 * f, (11 - k * 1.1) * f, [220, 228, 240]); g.rect(hx - 1.2 * f, 11 * f, 2.6 * f, 0.9 * f, [226, 190, 90]); }
    else if (w === 'cannon') { g.rect(hx - 1.4 * f, 6.4 * f, 3.4 * f, 2.6 * f, [40, 40, 48]); g.rect(hx + 1.6 * f, 6 * f, 1 * f, 3.4 * f, [70, 70, 80]); g.ell(hx - 1 * f, 9.4 * f, 1.1 * f, 1.1 * f, [96, 64, 40]); }
    else if (w === 'staff') { g.line(hx, 15 * f, hx, 2.5 * f, [120, 88, 52]); g.ell(hx, 2 * f, 1.3 * f, 1.3 * f, P.a); }
    eyes(g, S, P, hat === 'helm' ? [[cx / f - 1.3, 5.1], [cx / f + 1.3, 5.1]] : hat === 'skull' ? [] : [[cx / f - 1.1, 4.5], [cx / f + 1.1, 4.5]]);
  },
  spider(g, S, P, o) {
    const f = S / 16;
    for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) { const x0 = 8 + sx * 2.4, y0 = 8.4 + (i - 1.5) * 0.9, kx = 8 + sx * (5.6 + (i % 2) * 0.8), ky = 4.4 + i * 2.4 + (o.fr ? ((i + (sx > 0 ? 1 : 0)) % 2 ? 0.9 : -0.9) : 0), x1 = 8 + sx * (7.2 - i * 0.2), y1 = 7.5 + i * 2.2; g.line(x0 * f, y0 * f, kx * f, ky * f, P.d); g.line(kx * f, ky * f, x1 * f, y1 * f, P.d); }
    g.ell(8 * f, 10 * f, 3.4 * f, 3.1 * f, P.b); g.ell(8 * f, 6.4 * f, 2.2 * f, 1.9 * f, P.b); g.ell(8 * f, 10.4 * f, 1.6 * f, 1.3 * f, P.a); eyes(g, S, P, [[7, 6], [9, 6], [7.4, 5.2], [8.6, 5.2]]);
  },
  golem(g, S, P, o) {
    const f = S / 16; g.rect(5 * f, 12.6 * f, 2.6 * f, 2.4 * f, P.d); g.rect(8.4 * f, 12.6 * f, 2.6 * f, 2.4 * f, P.d);
    g.rect(4 * f, 6.2 * f, 8 * f, 6.8 * f, P.b); g.rect(2.2 * f, 6 * f, 2.6 * f, 4.6 * f, P.l); g.rect(11.2 * f, 6 * f, 2.6 * f, 4.6 * f, P.l); g.rect(1.8 * f, 10.4 * f, 2.8 * f, 2.4 * f, P.d); g.rect(11.4 * f, 10.4 * f, 2.8 * f, 2.4 * f, P.d);
    g.rect(6 * f, 2.8 * f, 4 * f, 3.6 * f, P.b); g.line(6 * f, 8 * f, 8 * f, 10 * f, P.a); g.line(8 * f, 10 * f, 7 * f, 12.4 * f, P.a); g.line(10.5 * f, 7.6 * f, 9.4 * f, 9.6 * f, P.a);
    if (o.horns) { g.tri(5.6 * f, 3.2 * f, 6.6 * f, 3.2 * f, 4.8 * f, 0.4 * f, P.l); g.tri(10.4 * f, 3.2 * f, 9.4 * f, 3.2 * f, 11.2 * f, 0.4 * f, P.l); }
    eyes(g, S, P, [[6.9, 4.4], [8.9, 4.4]]);
  },
  wraith(g, S, P, o) {
    const f = S / 16; for (let y = 3; y <= 14.6; y += 0.5) { const wd = 2.2 + (y - 3) * 0.42; g.rect((8 - wd) * f, y * f, wd * 2 * f, 0.6 * f, y > 9 ? P.d : P.b); }
    g.ell(8 * f, 5.4 * f, 3.1 * f, 3.1 * f, P.b); g.ell(8 * f, 6 * f, 1.9 * f, 1.9 * f, [14, 10, 26]); g.ell(3.4 * f, 9 * f, 1.4 * f, 2.4 * f, P.b); g.ell(12.6 * f, 9 * f, 1.4 * f, 2.4 * f, P.b);
    for (let x = 1; x < 15; x += 2) g.set(x * f, 14.8 * f, null);
    if (o.crown) { g.rect(5.6 * f, 1.4 * f, 4.8 * f, 0.9 * f, P.a); for (const dx of [-2, 0, 2]) g.tri((8 + dx - 0.6) * f, 1.5 * f, (8 + dx + 0.6) * f, 1.5 * f, (8 + dx) * f, -0.2 * f, P.a); }
    eyes(g, S, { ...P, e: [150, 255, 240] }, [[6.8, 6], [9.2, 6]]);
  },
  drake(g, S, P) {
    const f = S / 16; g.tri(6 * f, 6 * f, 2.4 * f, 0.8 * f, 9.6 * f, 2.2 * f, P.d); g.tri(6 * f, 6.4 * f, 9.6 * f, 2.2 * f, 10 * f, 7 * f, P.b);
    g.ell(7 * f, 9.8 * f, 4.8 * f, 2.8 * f, P.b); g.line(3 * f, 10.6 * f, 0.6 * f, 13 * f, P.d, 2); g.ell(11.2 * f, 6.4 * f, 1.5 * f, 3 * f, P.b); g.ell(12.8 * f, 3.9 * f, 2.3 * f, 1.7 * f, P.b); g.ell(14.4 * f, 4.5 * f, 1.3 * f, 0.9 * f, P.l);
    g.tri(11.6 * f, 2.6 * f, 12.6 * f, 2.6 * f, 11 * f, 0.4 * f, P.l); for (const x of [4.6, 8.4]) g.rect(x * f, 12 * f, 1.6 * f, 2.8 * f, P.d); g.rect(5 * f, 11.4 * f, 4.8 * f, 1 * f, P.a); eyes(g, S, P, [[13, 3.5]]);
  },
  eye(g, S, P, o) {
    const f = S / 16; for (let i = 0; i < 5; i++) { const x = 4 + i * 2, w = Math.sin(i * 1.7) * 1.2; g.line(x * f, 11.5 * f, (x + w) * f, 14.8 * f, P.d, 1); }
    g.ell(8 * f, 8 * f, 5.8 * f, 5.4 * f, P.b);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; g.tri((8 + Math.cos(a) * 5.4) * f, (8 + Math.sin(a) * 5) * f, (8 + Math.cos(a + 0.2) * 5.4) * f, (8 + Math.sin(a + 0.2) * 5) * f, (8 + Math.cos(a + 0.1) * 7.4) * f, (8 + Math.sin(a + 0.1) * 7) * f, P.d); }
    g.ell(8 * f, 8 * f, 3.8 * f, 3.3 * f, [244, 240, 228]); g.ell(8 * f, 8 * f, 1.9 * f, 1.9 * f, o.dark ? [180, 60, 160] : P.a); g.eye(7.6 * f, 7.6 * f, [18, 10, 24], S >= 24);
  },
  wisp(g, S, P, o) {
    const f = S / 16; g.ell(8 * f, 12.6 * f, 1.1 * f, 1.1 * f, P.d); g.ell(8 * f, 10.6 * f, 2 * f, 2.2 * f, P.d); g.ell(8 * f, 7.4 * f, 4.2 * f, 4.4 * f, P.b); g.ell(8 * f, 7.6 * f, 2.4 * f, 2.6 * f, o.dark ? P.d : P.l);
    for (const sx of [-1, 1]) g.tri((8 + sx * 3.4) * f, 5 * f, (8 + sx * (o.fr ? 5 : 5.6)) * f, (o.fr ? 1.4 : 2.4) * f, (8 + sx * 4.6) * f, 6.4 * f, P.l); eyes(g, S, P, [[6.6, 7.2], [9.4, 7.2]]);
  },
  larva(g, S, P) {
    const f = S / 16; for (let i = 0; i < 4; i++) g.ell((3.6 + i * 2.8) * f, (10 - Math.sin(i * 1.2) * 1.2) * f, (2.4 - i * 0.12) * f, (2.5 - i * 0.12) * f, i % 2 ? P.b : P.l); g.ell(13 * f, 8.4 * f, 2.3 * f, 2.2 * f, P.b);
    for (let i = 0; i < 4; i++) g.rect((3 + i * 2.8) * f, 12.3 * f, 0.9 * f, 1.8 * f, P.d); eyes(g, S, P, [[13.4, 7.8]]);
  },
  plant(g, S, P, o) {
    const f = S / 16; g.rect(7 * f, 8 * f, 2 * f, 6.4 * f, P.d); g.ell(4.6 * f, 12 * f, 2.2 * f, 0.9 * f, P.d); g.ell(11.4 * f, 12.6 * f, 2.2 * f, 0.9 * f, P.d);
    const n = o.spiky ? 7 : 6;
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; if (o.spiky) g.tri((8 + Math.cos(a) * 2.4) * f, (6 + Math.sin(a) * 2.4) * f, (8 + Math.cos(a + 0.5) * 2.4) * f, (6 + Math.sin(a + 0.5) * 2.4) * f, (8 + Math.cos(a + 0.25) * 6.2) * f, (6 + Math.sin(a + 0.25) * 6.2) * f, P.l); else g.ell((8 + Math.cos(a) * 3.2) * f, (6 + Math.sin(a) * 3) * f, 2 * f, 1.8 * f, i % 2 ? P.l : P.b); }
    g.ell(8 * f, 6 * f, 2.6 * f, 2.6 * f, P.a); eyes(g, S, { ...P, e: [30, 18, 36] }, [[7, 5.8], [9, 5.8]]);
  },
  stump(g, S, P) {
    const f = S / 16; g.rect(3.6 * f, 6 * f, 8.8 * f, 7.6 * f, P.d); g.ell(8 * f, 6.2 * f, 4.8 * f, 2.2 * f, P.l); g.ell(8 * f, 6.2 * f, 3 * f, 1.2 * f, P.b); g.ell(8 * f, 13.6 * f, 5.2 * f, 1.4 * f, P.d);
    for (const x of [5.4, 8, 10.6]) g.line(x * f, 8 * f, (x - 0.3) * f, 13 * f, darken(P.d, 0.2)); g.tri(3 * f, 14 * f, 5 * f, 13 * f, 2 * f, 15 * f, P.d); eyes(g, S, { ...P, e: [255, 214, 120] }, [[6.4, 9.4], [9.6, 9.4]]);
  },
  nest(g, S, P) {
    const f = S / 16; g.ell(8 * f, 11.4 * f, 7 * f, 3.6 * f, P.d); g.ell(8 * f, 10.2 * f, 5.4 * f, 2.4 * f, [28, 18, 22]);
    for (let i = 0; i < 9; i++) { const x = 2 + i * 1.5, y = 9.4 + (i % 3) * 1.2; g.line(x * f, y * f, (x + 1.8) * f, (y - 2.2) * f, P.b); } for (let i = 0; i < 3; i++) g.ell((6 + i * 2) * f, 10 * f, 0.8 * f, 0.6 * f, P.a);
    eyes(g, S, { ...P, e: [255, 90, 90] }, [[7, 10], [9, 10]]);
  },
  coral(g, S, P) {
    const f = S / 16; g.ell(8 * f, 14 * f, 4.4 * f, 1.4 * f, P.d);
    for (const [x, ang, len] of [[8, 0, 9], [6, -0.5, 7], [10, 0.5, 7], [4.4, -0.8, 5], [11.6, 0.8, 5]]) { const x1 = x + Math.sin(ang) * len * 0.6, y1 = 13 - Math.cos(ang) * len; g.line(x * f, 13.4 * f, x1 * f, y1 * f, P.b, 2); g.ell(x1 * f, y1 * f, 1.1 * f, 1.1 * f, P.l); }
    g.ell(8 * f, 9 * f, 1.4 * f, 1.4 * f, P.a); eyes(g, S, P, [[8, 8.6]]);
  },
  cocoon(g, S, P) {
    const f = S / 16; g.ell(8 * f, 8.6 * f, 4.2 * f, 6 * f, P.b); for (let i = 0; i < 5; i++) g.line((4.4 + i * 0.4) * f, (4.6 + i * 2) * f, (11.6 - i * 0.4) * f, (5.4 + i * 2) * f, P.l);
    g.line(8 * f, 2.6 * f, 8 * f, 0.4 * f, P.d); g.line(2.4 * f, 14.4 * f, 6 * f, 12.8 * f, P.d); g.line(13.6 * f, 14.4 * f, 10 * f, 12.8 * f, P.d); eyes(g, S, { ...P, e: [190, 150, 255] }, [[7, 8], [9, 8]]);
  },
  wagon(g, S, P) {
    const f = S / 16; g.rect(2 * f, 7 * f, 12 * f, 5 * f, P.b); g.rect(1.4 * f, 4 * f, 13.2 * f, 3.2 * f, P.a); for (let i = 1; i < 6; i += 2) g.rect((1.4 + i * 2.2) * f, 4 * f, 2.2 * f, 3.2 * f, P.l);
    g.rect(7 * f, 0.8 * f, 2 * f, 3.4 * f, P.d); g.ell(8 * f, 1.2 * f, 1.6 * f, 1.6 * f, P.a); g.ell(4.6 * f, 12.6 * f, 2.2 * f, 2.2 * f, P.d); g.ell(11.4 * f, 12.6 * f, 2.2 * f, 2.2 * f, P.d); g.ell(4.6 * f, 12.6 * f, 0.8 * f, 0.8 * f, P.l); g.ell(11.4 * f, 12.6 * f, 0.8 * f, 0.8 * f, P.l);
    g.rect(5 * f, 8 * f, 6 * f, 2.4 * f, P.d); g.eye(8 * f, 9 * f, [255, 244, 176]);
  },
  crystal(g, S, P, o) {
    const f = S / 16, top = o.tall ? 0.6 : 1.6;
    g.tri(8 * f, top * f, 11.6 * f, 8 * f, 8 * f, 8 * f, P.l); g.tri(8 * f, top * f, 4.4 * f, 8 * f, 8 * f, 8 * f, P.b); g.tri(8 * f, 15 * f, 11.6 * f, 8 * f, 8 * f, 8 * f, P.d); g.tri(8 * f, 15 * f, 4.4 * f, 8 * f, 8 * f, 8 * f, P.b);
    g.line(8 * f, (top + 1) * f, 8 * f, 14 * f, P.a); g.eye(7 * f, 6 * f, [255, 255, 255]);
  },
  totem(g, S, P, o) {
    const f = S / 16;
    g.rect(3 * f, 12.6 * f, 10 * f, 2.2 * f, P.d); g.rect(4 * f, 11.2 * f, 8 * f, 1.6 * f, P.b); g.rect(5.4 * f, 5 * f, 5.2 * f, 6.4 * f, P.b); g.rect(4.4 * f, 3.4 * f, 7.2 * f, 1.8 * f, P.d);
    for (const y of [7, 9.6]) g.rect(5.4 * f, y * f, 5.2 * f, 0.7 * f, P.d);
    g.rect(3.6 * f, 8.4 * f, 1.8 * f, 3.4 * f, P.d); g.rect(10.6 * f, 8.4 * f, 1.8 * f, 3.4 * f, P.d);
    g.tri(8 * f, 6 * f, 9.8 * f, 8.2 * f, 8 * f, 10.4 * f, P.a); g.tri(8 * f, 6 * f, 6.2 * f, 8.2 * f, 8 * f, 10.4 * f, lighten(P.a, 0.25));
    const t = o.top;
    if (t === 'flame') { g.tri(6.4 * f, 3.4 * f, 9.6 * f, 3.4 * f, 8 * f, 0.2 * f, P.a); g.tri(7.2 * f, 3.4 * f, 8.8 * f, 3.4 * f, 8 * f, 1.4 * f, [255, 246, 190]); }
    else if (t === 'prongs') { for (const dx of [-2.2, 0, 2.2]) g.line((8 + dx) * f, 3.4 * f, (8 + dx * 1.3) * f, 0.2 * f, P.a); }
    else if (t === 'feathers') { for (const dx of [-2.4, 0, 2.4]) g.ell((8 + dx) * f, 1.8 * f, 0.8 * f, 1.8 * f, P.l); }
    else if (t === 'skull') { g.ell(8 * f, 2 * f, 2 * f, 1.7 * f, [236, 232, 216]); g.eye(7 * f, 2 * f, [30, 24, 36]); g.eye(9 * f, 2 * f, [30, 24, 36]); }
    else if (t === 'snake') { g.line(6 * f, 3.4 * f, 7 * f, 1 * f, P.a, 2); g.line(7 * f, 1 * f, 9.4 * f, 0.6 * f, P.a); }
    else g.ell(8 * f, 2 * f, 1.8 * f, 1.8 * f, P.a);
    g.eye(8 * f, 8 * f, [255, 255, 255]);
  },
};

/* Moonlight Village and its realm sources */
Object.assign(ARCH, {
  mantis(g, S, P, o) { // a tall green mantis: folded scythe arms, long thorax, triangular head with big eyes
    const f = S / 16, b = P.b, d = P.d, l = P.l, k = o.fr ? 1 : 0;
    for (const [x0, x1] of [[6, 3], [7.4, 5.4], [8.8, 10.6], [10, 13]]) g.line(x0 * f, 11 * f, (x1 + (k && x0 < 8 ? -0.6 : k ? 0.6 : 0)) * f, 15 * f, d);
    g.ell(8 * f, 11.6 * f, 2.4 * f, 3.4 * f, b); g.ell(8 * f, 12.6 * f, 1.4 * f, 2.2 * f, l); g.rect(7.2 * f, 5.6 * f, 1.6 * f, 5 * f, b);
    g.ell(5 * f, 9.4 * f, 2.6 * f, 1.2 * f, [200, 240, 170]); g.ell(11 * f, 9.4 * f, 2.6 * f, 1.2 * f, [200, 240, 170]); // folded wings
    const ay = k ? -0.8 : 0; g.line(7 * f, 6.4 * f, 4 * f, (5 + ay) * f, b, 2); g.line(4 * f, (5 + ay) * f, 3.2 * f, (1.6 + ay) * f, l); g.line(9 * f, 6.4 * f, 12 * f, (5 + ay) * f, b, 2); g.line(12 * f, (5 + ay) * f, 12.8 * f, (1.6 + ay) * f, l);
    g.tri(5.4 * f, 3.6 * f, 10.6 * f, 3.6 * f, 8 * f, 6.6 * f, b); g.line(7.2 * f, 2.4 * f, 5.6 * f, 0.2 * f, d); g.line(8.8 * f, 2.4 * f, 10.4 * f, 0.2 * f, d);
    g.ell(5.8 * f, 3.6 * f, 1.2 * f, 1.2 * f, P.a || l); g.ell(10.2 * f, 3.6 * f, 1.2 * f, 1.2 * f, P.a || l); g.eye(5.8 * f, 3.4 * f, [30, 40, 20], S >= 24); g.eye(10.2 * f, 3.4 * f, [30, 40, 20], S >= 24);
  },
  flower(g, S, P, o) { // a great rose blossom with a face in its heart (o.big), or a small closed bloom
    const f = S / 16, pet = P.b, dk = P.d, k = o.fr ? 0.4 : 0;
    if (!o.big) { g.rect(7.4 * f, 9 * f, 1.2 * f, 6 * f, [60, 130, 50]); g.ell(5.4 * f, 12.6 * f, 2 * f, 0.9 * f, [70, 150, 60]); g.ell(10.6 * f, 12 * f, 2 * f, 0.9 * f, [70, 150, 60]); g.ell(8 * f, 6.4 * f, (3.6 + k) * f, 4 * f, pet); g.tri(4.8 * f, 7 * f, 11.2 * f, 7 * f, 8 * f, 0.6 * f, lighten(pet, 0.2)); g.line(8 * f, 2 * f, 8 * f, 9 * f, dk); eyes(g, S, { ...P, e: [60, 20, 40] }, [[6.8, 7.4], [9.2, 7.4]]); return; }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + k * 0.3; g.ell((8 + Math.cos(a) * 4.6) * f, (8 + Math.sin(a) * 4.2) * f, 3 * f, 2.6 * f, i % 2 ? pet : darken(pet, 0.18)); }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.5; g.ell((8 + Math.cos(a) * 2.8) * f, (8 + Math.sin(a) * 2.5) * f, 2.2 * f, 2 * f, lighten(pet, 0.18)); }
    g.ell(8 * f, 8 * f, 2.8 * f, 2.6 * f, P.a || [255, 240, 200]); g.ell(8 * f, 9.2 * f, 1.2 * f, 0.6 * f, dk); eyes(g, S, { ...P, e: [90, 20, 60] }, [[6.8, 7.4], [9.2, 7.4]]);
  },
  shrine(g, S, P, o) { // a pale stone lantern-shrine capped with a horned spirit helmet
    const f = S / 16, st = P.b, dk = P.d, glow = P.a || [160, 220, 255];
    g.rect(4 * f, 13.2 * f, 8 * f, 2 * f, darken(st, 0.25)); g.rect(5 * f, 11.4 * f, 6 * f, 2 * f, st); g.rect(6.6 * f, 8.6 * f, 2.8 * f, 3 * f, darken(st, 0.1));
    g.rect(4.6 * f, 6.4 * f, 6.8 * f, 2.6 * f, st); g.rect(6 * f, 6.8 * f, 4 * f, 1.8 * f, o.fr ? lighten(glow, 0.3) : glow);
    g.ell(8 * f, 4.6 * f, 4.4 * f, 2.6 * f, [236, 236, 244]); g.rect(3.6 * f, 4.6 * f, 8.8 * f, 1.4 * f, [236, 236, 244]); g.rect(6.4 * f, 4.8 * f, 3.2 * f, 0.8 * f, dk);
    g.tri(4 * f, 3.4 * f, 5.4 * f, 3 * f, 2.6 * f, 0.2 * f, [236, 236, 244]); g.tri(12 * f, 3.4 * f, 10.6 * f, 3 * f, 13.4 * f, 0.2 * f, [236, 236, 244]); g.set(8 * f, 2.2 * f, glow);
    g.eye(7 * f, 7.6 * f, [255, 255, 255]); g.eye(9 * f, 7.6 * f, [255, 255, 255]);
  },
  dancer(g, S, P, o) { // a festival dancer in a long kimono with wide sleeves; hair, ears, tails and props vary
    const f = S / 16, cx = 8 * f, robe = P.b, trim = P.d, sk = [250, 222, 198], hair = o.hairc || [36, 28, 44], sw = o.fr ? 0.6 : 0;
    if (o.tails) for (const dx of [-4.6, -3.4, 3.4, 4.6, 0]) g.ell(cx + dx * f, (11 - Math.abs(dx) * 0.4) * f, 1.4 * f, 3 * f, [255, 160, 80]);
    if (o.hair === 'long' || o.hair === 'fox') g.rect(cx - 2.8 * f, 3.6 * f, 5.6 * f, 6.4 * f, hair);
    g.tri(cx - 4.6 * f, 15 * f, cx + 4.6 * f, 15 * f, cx, 6.4 * f, robe); g.rect(cx - 2.8 * f, 7 * f, 5.6 * f, 6.4 * f, robe); g.rect(cx - 2.8 * f, 10 * f, 5.6 * f, 1 * f, trim); g.line(cx - 1 * f, 7 * f, cx + 1 * f, 10 * f, lighten(robe, 0.4));
    g.ell(cx - (4.4 + sw) * f, (9.6 - sw) * f, 2 * f, 2.6 * f, robe); g.ell(cx + (4.4 + sw) * f, (9.6 + sw) * f, 2 * f, 2.6 * f, robe); g.ell(cx - (4.4 + sw) * f, (11.4 - sw) * f, 1.6 * f, 0.6 * f, trim); g.ell(cx + (4.4 + sw) * f, (11.4 + sw) * f, 1.6 * f, 0.6 * f, trim);
    g.ell(cx, 4.8 * f, 2.6 * f, 2.6 * f, sk); g.ell(cx, 3.2 * f, 2.8 * f, 1.6 * f, hair);
    if (o.hair === 'sage') { g.ell(cx, 1 * f, 1.2 * f, 1.1 * f, hair); g.ell(cx, 7 * f, 1.4 * f, 1.4 * f, [220, 220, 230]); }
    if (o.hair === 'bun') { g.ell(cx - 2.2 * f, 2 * f, 1.3 * f, 1.3 * f, hair); g.ell(cx + 2.2 * f, 2 * f, 1.3 * f, 1.3 * f, hair); g.set(cx + 2.2 * f, 1.4 * f, P.a); }
    if (o.hair === 'fox') { g.tri(cx - 2.8 * f, 3 * f, cx - 1 * f, 2.4 * f, cx - 2.6 * f, -0.2 * f, [255, 160, 80]); g.tri(cx + 2.8 * f, 3 * f, cx + 1 * f, 2.4 * f, cx + 2.6 * f, -0.2 * f, [255, 160, 80]); g.set(cx - 2.2 * f, 1.6 * f, [255, 230, 220]); g.set(cx + 2.2 * f, 1.6 * f, [255, 230, 220]); }
    if (o.hair === 'long') g.rect(cx - 2.4 * f, 2.4 * f, 4.8 * f, 0.8 * f, P.a);
    if (o.prop === 'fan') g.tri(cx + 5.4 * f, (8 + sw) * f, cx + 8 * f, (5 + sw) * f, cx + 8 * f, (9.6 + sw) * f, [236, 236, 250]);
    else if (o.prop === 'drum') { g.ell(cx + 5.6 * f, 12.6 * f, 2.4 * f, 1.8 * f, [160, 50, 40]); g.ell(cx + 5.6 * f, 12 * f, 2 * f, 0.8 * f, [244, 226, 190]); g.line(cx - 6 * f, (7 - sw) * f, cx - 4.4 * f, 9.6 * f, [120, 80, 50]); }
    else if (o.prop === 'flower') { g.line(cx + 5.4 * f, 11 * f, cx + 6.4 * f, (5 + sw) * f, [70, 140, 60]); g.ell(cx + 6.4 * f, (4.6 + sw) * f, 1.6 * f, 1.6 * f, [255, 150, 200]); g.set(cx + 6.4 * f, (4.6 + sw) * f, [255, 240, 120]); }
    else if (o.prop === 'lantern') { g.line(cx + 5.4 * f, 9 * f, cx + 5.4 * f, 6 * f, [80, 60, 40]); g.ell(cx + 5.4 * f, 6 * f, 1.4 * f, 1.8 * f, [255, 120, 90]); g.set(cx + 5.4 * f, 6 * f, [255, 230, 150]); }
    eyes(g, S, { ...P, e: o.eyec || [40, 30, 50] }, [[7, 4.8], [9, 4.8]]);
  },
  bell(g, S, P) { const f = S / 16; g.rect(7 * f, 0.4 * f, 2 * f, 2.4 * f, [120, 80, 40]); g.ell(8 * f, 7.4 * f, 4.6 * f, 5 * f, P.b); g.rect(3 * f, 9 * f, 10 * f, 3 * f, P.b); g.rect(2.4 * f, 11.4 * f, 11.2 * f, 1.2 * f, P.d); g.ell(8 * f, 13.2 * f, 1.4 * f, 1.4 * f, P.d); g.line(5.4 * f, 5 * f, 5.4 * f, 10 * f, lighten(P.b, 0.4)); },
});
const TOT = (top) => ['totem', { top }];
const AR = {
  reefdart: ['fish'], glassjelly: ['jelly'], hatchetfish: ['fish', { tall: 1 }], siphonchain: ['fish', { long: 1 }], anglerkin: ['fish', { lure: [154, 255, 216], teeth: 1 }], gulpereel: ['fish', { long: 1, teeth: 1 }], isopod: ['isopod'], tripodfish: ['fish', { legs: 1 }], snailfish: ['fish'], ventcrab: ['crab'],
  gravewarden: ['humanoid', { hat: 'hood', weapon: 'staff', bulk: 1.2 }], wreckcaptain: ['humanoid', { hat: 'tricorn', weapon: 'cutlass', bulk: 1.3, beard: 1 }], rimesentinel: ['golem'], slagsmith: ['humanoid', { bulk: 1.45, weapon: 'club', beard: 1 }], swarmqueen: ['moth', { big: 1 }], gallowsghost: ['wraith'],
  puttycrawler: ['larva'], cavebat: ['flyer'], clayblob: ['blob'], claybit: ['blob'], chertgolem: ['golem'],
  forestgoblin: ['humanoid', { hat: 'hood', weapon: 'sword', bulk: 0.88, skin: [140, 170, 70] }], armorsquirrel: ['squirrel', { armor: 1 }], bigsquirrel: ['squirrel'], minibutterfly: ['butterfly'],
  minimegamoth: ['moth'], megamoth: ['moth', { big: 1 }],
  pirate: ['humanoid', { hat: 'bandana', weapon: 'cutlass' }], piratebrute: ['humanoid', { hat: 'bandana', weapon: 'cutlass', bulk: 1.2, beard: 1 }], piratecannoneer: ['humanoid', { hat: 'tricorn', weapon: 'cannon' }],
  parrot: ['parrot'], monkey: ['monkey'], giantcrab: ['crab'], dreadstump: ['humanoid', { hat: 'tricorn', weapon: 'cutlass', bulk: 1.35, beard: 1, peg: 1 }],
  slime: ['blob'], partyslime: ['blob'], crab: ['crab'], gull: ['flyer'], goblin: ['humanoid', { hat: 'hood', weapon: 'club', bulk: 0.92 }], wolf: ['beast'], imp: ['humanoid', { hat: 'horn', wings: 1, bulk: 0.9 }],
  ogre: ['humanoid', { bulk: 1.45, weapon: 'club' }], wisp: ['wisp'], spider: ['spider'], golem: ['golem'], wraith: ['wraith'], drake: ['drake'], dknight: ['humanoid', { hat: 'helm', weapon: 'sword', bulk: 1.2 }],
  horror: ['eye'], seraph: ['humanoid', { hat: 'halo', wings: 1, weapon: 'staff' }], bone: ['humanoid', { hat: 'skull', weapon: 'sword', skin: [236, 232, 216] }], bat: ['flyer', { wing: 'bat' }],
  larva: ['larva'], wasp: ['flyer', { stripes: 1 }], priest: ['humanoid', { hat: 'hood', weapon: 'staff' }], voidling: ['wisp', { dark: 1 }], thief: ['humanoid', { hat: 'hood', bulk: 0.85 }],
  gorgon: ['humanoid', { hat: 'crown', bulk: 1.2, weapon: 'staff' }], colossus: ['golem', { horns: 1 }], warlord: ['humanoid', { hat: 'helm', crownToo: 1, weapon: 'sword', bulk: 1.3 }],
  lich: ['humanoid', { hat: 'skull', crownToo: 1, weapon: 'staff', skin: [236, 232, 216] }], brood: ['flyer', { stripes: 1 }], tideseraph: ['humanoid', { hat: 'halo', wings: 1, weapon: 'staff', bulk: 1.1 }],
  maw: ['eye', { dark: 1 }], nest: ['nest'], stump: ['stump'], brazier: TOT('flame'), pod: ['plant'], cairn: TOT(), rod: TOT('prongs'), soulflame: TOT('flame'), thornmother: ['plant', { spiky: 1 }],
  behemoth: ['golem', { horns: 1 }], hydra: ['drake'], passtitan: ['golem'], herald: ['humanoid', { hat: 'halo', wings: 1, weapon: 'staff' }], revenant: ['wraith', { crown: 1 }], forgemaster: ['golem', { horns: 1 }],
  bogtitan: ['golem'], wailer: ['wraith'], shackle: ['wraith'], jailer: ['humanoid', { hat: 'helm', weapon: 'spear', bulk: 1.1 }], sparkling: ['wisp'], bloomling: ['plant'], thistle: ['plant', { spiky: 1 }],
  crystal: ['crystal'], obelisk: ['crystal', { tall: 1 }], hollowwarden: ['wraith', { crown: 1 }], gloamqueen: ['humanoid', { hat: 'crown', wings: 1, bulk: 1.1 }], sentry: TOT(), halberdier: ['humanoid', { hat: 'helm', weapon: 'spear', bulk: 1.2 }],
  bannerman: ['humanoid', { hat: 'helm', weapon: 'staff' }], marshal: ['humanoid', { hat: 'helm', crownToo: 1, weapon: 'sword', bulk: 1.3 }], frostling: ['wisp'], iceguard: ['humanoid', { hat: 'helm', weapon: 'spear', bulk: 1.2 }],
  rimecaster: ['wraith'], rimewyrm: ['drake'], coral: ['coral'], windtotem: TOT('feathers'), warren: ['nest'], kindle: TOT('flame'), bonetotem: TOT('skull'), cocoon: ['cocoon'], idol: TOT('snake'), vent: TOT('flame'),
  pylon: ['crystal', { tall: 1 }], matriarch: ['crab'], roc: ['flyer'], warrenking: ['humanoid', { hat: 'crown', weapon: 'club', bulk: 1.25 }], stag: ['beast', { antlers: 1 }], chieftain: ['humanoid', { hat: 'horn', weapon: 'club', bulk: 1.5 }],
  reveler: ['humanoid', { hat: 'hood', weapon: 'staff', bulk: 0.95 }], fireworker: TOT('prongs'), lanternwisp: ['wisp'], puppet: ['humanoid', { hat: 'helm', weapon: 'club', bulk: 1.1 }], wagon: ['wagon'],
  ringmaster: ['humanoid', { hat: 'crown', weapon: 'club', bulk: 1.3 }], jester: ['humanoid', { hat: 'horn', crownToo: 1, wings: 1, weapon: 'staff', bulk: 1.2 }],
  mantis: ['mantis'], blossom: ['flower', { big: 1 }], bloom: ['flower'], eshrine: ['shrine'], shrinespirit: ['wisp'], moonbell: ['bell'],
  genji: ['dancer', { hair: 'sage', prop: 'fan', hairc: [200, 200, 214] }], kaguya: ['dancer', { hair: 'bun', prop: 'drum', hairc: [60, 30, 30] }], miko: ['dancer', { hair: 'long', prop: 'flower', hairc: [40, 24, 60] }],
  kitsune: ['dancer', { hair: 'fox', tails: 1, prop: 'lantern', hairc: [250, 240, 236], eyec: [200, 60, 40] }], umi: ['dancer', { hair: 'fox', prop: 'lantern', hairc: [250, 240, 236], eyec: [200, 60, 40] }],
  weaver: ['spider'], sovpillar: TOT('flame'), sovereign: ['humanoid', { hat: 'crown', wings: 1, weapon: 'sword', bulk: 1.3 }],
};

/** Enemy sprite: size follows the hitbox radius so art and collision match. */
/** Enemy sprite; frame 1 is the second animation frame (step, wing flap, squash) for archetypes that have one. */
export function enemySprite(def, frame = 0) {
  if (frame) return (def._spr1 ||= buildEnemy(def, 1));
  return (def._spr ||= buildEnemy(def, 0));
}
/** Archetypes that fly: they flap all the time, even while hovering in place. */
export const enemyFlies = (def) => ['flyer', 'parrot', 'butterfly', 'moth', 'wisp'].includes((AR[def.id] || [])[0]);
/** Sprite for a non-combat character (Village Girl Umi, resting dancers): any id with an AR entry. */
export const npcSprite = (id, pal, r = 0.9, frame = 0) => enemySprite(NPCS[id] ||= { id, pal, r }, frame);
const NPCS = {};
function buildEnemy(def, fr) {
  return ((() => {
    const S = def.r < 0.6 ? 16 : def.r < 1 ? 20 : def.r < 1.3 ? 24 : 32, [name, opt = {}] = AR[def.id] || (def.keeper ? ['humanoid', { hat: 'helm', weapon: 'spear', bulk: 1.25 }] : def.piece ? TOT() : def.nest ? ['nest'] : ['blob']);
    const g = new Grid(S, S), P = palette(def, opt); ARCH[name](g, S, P, { ...opt, fr });
    return paint(S, S, finish(g));
  })());
}

/* ---------- player ---------- */
const PCACHE = {};
export function playerSprite(cls, skin, frame = 0) {
  const hit = PCACHE[cls]?.[skin || '']?.[frame]; if (hit) return hit;
  const spr = buildPlayer(cls, skin, frame); ((PCACHE[cls] ||= {})[skin || ''] ||= [])[frame] = spr; return spr;
}
function buildPlayer(cls, skin, frame) {
  if (SKINS[skin]?.anime) return buildSkin(cls, SKINS[skin].anime, frame);
  const C = { ...CLASSES[cls], ...(SKINS[skin] ? { color: SKINS[skin].color, trim: SKINS[skin].trim } : {}) };
  {
    const g = new Grid(16, 16), b = rgb(C.color), t = rgb(C.trim), d = darken(b, 0.32), sk = [236, 196, 158], boot = [70, 52, 44], steel = [176, 188, 204], wood = [140, 100, 60], step = frame === 1;
    if (['rogue', 'archer', 'assassin', 'huntress', 'trickster', 'mystic', 'necromancer', 'druid', 'bard', 'summoner', 'ninja'].includes(cls)) g.tri(4.6, 7.4, 11.4, 7.4, 8, 14.6, darken(b, 0.3));
    g.rect(5.8, step ? 11.6 : 12, 2, 3, boot); g.rect(8.4, step ? 12.4 : 12, 2, step ? 2.4 : 3, boot);
    g.rect(5, 7.4, 6, 5, b); g.rect(5, 11, 6, 1, t); g.rect(3.8, 7.8, 1.6, 4, b); g.rect(10.6, 7.8, 1.6, 4, b); g.rect(3.8, 11.4, 1.6, 1, sk); g.rect(10.6, 11.4, 1.6, 1, sk);
    g.ell(8, 4.7, 2.5, 2.6, sk);
    switch (cls) {
      case 'pyromancer': g.tri(4.4, 3.8, 11.6, 3.8, 8, -0.2, b); g.rect(4.4, 3.4, 7.2, 1, t); g.ell(8, 4, 3.8, 0.7, d); g.line(12.8, 14.6, 12.8, 3, [120, 84, 52]); g.ell(12.8, 2.4, 1.4, 1.4, t); break;
      case 'rogue': g.ell(8, 3.8, 3.3, 3, d); g.ell(8, 4.9, 1.9, 1.8, sk); g.rect(5.8, 4.4, 4.4, 0.9, [40, 30, 26]); g.line(12.8, 11.6, 12.8, 8, [200, 208, 224]); g.set(12.8, 12.4, t); g.rect(5, 10.6, 6, 0.8, [90, 60, 40]); break;
      case 'archer': g.ell(8, 3.2, 3.2, 1.8, d); g.rect(4.6, 3.6, 6.8, 0.8, t); g.line(10.6, 3, 13, 0.4, [230, 70, 60]); for (let a = -1.2; a <= 1.2; a += 0.2) g.set(2.6 - Math.cos(a) * 0.9, 8 + Math.sin(a) * 4.2, wood); g.line(2.4, 4, 2.4, 12, [236, 232, 220]); g.rect(11.6, 6.4, 1.4, 4.6, wood); g.set(11.8, 6, [240, 240, 240]); g.set(12.6, 5.8, [230, 70, 60]); break;
      case 'wizard': g.tri(4.2, 4, 11.8, 4, 9, -1, b); g.ell(8, 4, 4.2, 0.8, d); g.set(8, 2, [255, 230, 110]); g.set(9.4, 0.4, [255, 230, 110]); g.line(12.8, 14.6, 12.8, 3, wood); g.ell(12.8, 2.4, 1.4, 1.4, [120, 200, 255]); g.eye(12.4, 2, [255, 255, 255]); break;
      case 'warrior': g.ell(8, 3.9, 3, 2.7, steel); g.tri(4.8, 3.6, 5.8, 3.6, 3.2, 0.4, [236, 228, 208]); g.tri(11.2, 3.6, 10.2, 3.6, 12.8, 0.4, [236, 228, 208]); g.rect(5.2, 4.4, 5.6, 1, [28, 24, 40]); g.line(13, 13, 13, 4, [210, 220, 232]); g.rect(11.8, 10.4, 2.4, 0.9, t); g.rect(3.6, 7.2, 2, 1.2, steel); g.rect(10.4, 7.2, 2, 1.2, steel); break;
      case 'priest': g.ell(8, 3.8, 3.2, 2.8, [240, 236, 220]); g.ell(8, 4.9, 1.9, 1.8, sk); g.ell(8, 0.9, 2.4, 0.8, t); g.ell(8, 1, 1.2, 0.3, null); g.rect(7.6, 8, 0.8, 3, t); g.rect(6.8, 8.8, 2.4, 0.8, t); g.line(13, 13, 13, 7, [200, 170, 110]); g.ell(13, 6.4, 1, 1, t); break;
      case 'knight': g.ell(8, 3.9, 3, 2.7, steel); g.rect(5.2, 4.4, 5.6, 1, [28, 24, 40]); g.ell(8, 0.9, 1.2, 1.5, t); g.line(13, 13, 13, 4, [210, 220, 232]); g.rect(11.8, 10.4, 2.4, 0.9, t); g.rect(1.6, 7.4, 3.6, 4.4, t); g.tri(1.6, 11.6, 5.2, 11.6, 3.4, 13.6, t); g.line(3.4, 8, 3.4, 12.6, steel); g.line(2, 9.4, 4.8, 9.4, steel); break;
      case 'paladin': g.ell(8, 3.9, 3, 2.7, [236, 224, 180]); g.rect(5.2, 4.4, 5.6, 1, [28, 24, 40]); for (const x of [5.6, 8, 10.4]) g.tri(x - 0.8, 1.8, x + 0.8, 1.8, x, 0.2, [255, 214, 96]); g.rect(7.6, 8, 0.8, 3, t); g.rect(6.8, 8.8, 2.4, 0.8, t); g.line(13, 13, 13, 4, [210, 220, 232]); g.rect(11.8, 10.4, 2.4, 0.9, [255, 214, 96]); break;
      case 'assassin': g.ell(8, 3.8, 3.3, 3, d); g.rect(5.6, 5.2, 4.8, 2, [26, 32, 26]); g.ell(5, 11.6, 0.9, 0.9, [122, 208, 74]); g.set(5, 10.6, [214, 222, 232]); g.line(12.8, 11.6, 12.8, 8, [200, 208, 224]); g.set(12.8, 12.4, t); g.line(12.8, 9, 12.8, 8.2, [122, 208, 74]); break;
      case 'necromancer': g.tri(4.4, 3.8, 11.6, 3.8, 8, -0.4, b); g.ell(8, 4.2, 3.8, 0.7, d); g.ell(8, 5, 2.2, 1.9, [236, 232, 216]); g.rect(7, 6.4, 2, 0.8, [236, 232, 216]); g.line(12.8, 14.6, 12.8, 3.6, [90, 70, 70]); g.ell(12.8, 2.6, 1.3, 1.2, [236, 232, 216]); g.set(12.4, 2.6, [30, 24, 36]); g.set(13.2, 2.6, [30, 24, 36]); g.ell(3.2, 8, 1, 1, t); break;
      case 'huntress': { const hr = [150, 90, 50]; g.ell(8, 3.4, 3.2, 2.4, hr); g.rect(4.6, 3.4, 1.2, 5, hr); g.rect(10.2, 3.4, 1.2, 5, hr); g.line(5, 2.8, 11, 2.8, t); g.set(8, 2.4, [120, 200, 90]); for (let a = -1.2; a <= 1.2; a += 0.2) g.set(13.4 + Math.cos(a) * 0.9, 8 + Math.sin(a) * 4.2, wood); g.line(13.2, 4, 13.2, 12, [236, 232, 220]); g.ell(3, 12.4, 1.3, 0.7, [150, 156, 176]); break; }
      case 'mystic': g.tri(4.4, 3.6, 11.6, 3.6, 8, -0.4, b); g.ell(8, 4, 3.8, 0.7, d); g.rect(5.8, 5.6, 4.4, 1.4, [200, 224, 255]); g.ell(2.6, 6, 1.4, 1.4, [200, 224, 255]); g.eye(2.2, 5.6, [255, 255, 255]); g.line(12.8, 14.6, 12.8, 3, wood); g.ell(12.8, 2.4, 1.2, 1.2, t); break;
      case 'trickster': g.tri(4.4, 4, 8, 4, 2.6, 0.4, b); g.tri(8, 4, 11.6, 4, 13.4, 0.4, t); g.ell(8, 4, 3.8, 0.7, d); g.set(2.6, 0.4, [255, 220, 90]); g.set(13.4, 0.4, [255, 220, 90]); g.tri(1.8, 9.6, 4.6, 9.6, 3.2, 6.8, [232, 160, 255]); g.set(3.2, 8.6, [255, 255, 255]); g.line(12.8, 11.6, 12.8, 8, [200, 208, 224]); g.set(12.8, 12.4, t); break;
      case 'sorcerer': g.ell(8, 3.4, 3.2, 1.8, [60, 20, 30]); g.rect(5.4, 1.8, 5.2, 1.2, [255, 208, 96]); for (const x of [5.8, 8, 10.2]) g.tri(x - 0.7, 1.9, x + 0.7, 1.9, x, 0.2, [255, 208, 96]); g.set(8, 2.4, [220, 40, 60]); g.rect(4.8, 7.2, 6.4, 1, t); g.line(13, 13, 13, 6, [255, 208, 96]); g.ell(13, 5.2, 1.3, 1.3, [220, 40, 60]); g.eye(12.6, 4.8, [255, 255, 255]); break;
      case 'ninja': g.ell(8, 3.8, 3.3, 3, [26, 26, 36]); g.rect(5.4, 5.6, 5.2, 1.6, [26, 26, 36]); g.rect(4.8, 3.4, 6.4, 0.9, t); g.line(4.8, 3.8, 2.4, 6.2, t); g.line(4.8, 4.2, 3, 7, t); g.line(13.4, 12.6, 13.8, 3.2, [220, 226, 240]); g.rect(12.6, 11.6, 1.6, 1.6, [40, 30, 30]); g.rect(12.4, 11.2, 2, 0.6, t); break;
      case 'samurai': g.ell(8, 3.6, 3.4, 2.4, [70, 30, 30]); g.rect(4.4, 4.2, 7.2, 0.8, [40, 20, 20]); g.tri(6, 2.2, 8, 2.8, 4, -0.4, [255, 200, 80]); g.tri(10, 2.2, 8, 2.8, 12, -0.4, [255, 200, 80]); g.rect(3.2, 7.2, 2.6, 1.6, t); g.rect(10.2, 7.2, 2.6, 1.6, t); g.line(13.4, 12.6, 13.8, 3.2, [220, 226, 240]); g.rect(12.6, 11.6, 1.6, 1.6, [40, 30, 30]); g.rect(12.4, 11.2, 2, 0.6, [255, 200, 80]); break;
      case 'bard': g.ell(8, 2.8, 3.6, 1.6, b); g.ell(9, 2.2, 2.6, 1.2, b); g.line(10.6, 2.2, 13.6, 0, [255, 240, 200]); g.ell(3, 10.2, 1.9, 2.1, [190, 128, 64]); g.set(3, 10.2, [60, 40, 20]); g.line(3.2, 8.2, 4, 4.6, [120, 80, 40]); g.set(4, 4.4, t); g.line(13, 13, 13, 6, wood); break;
      case 'summoner': g.tri(4.4, 3.6, 11.6, 3.6, 8, -0.2, b); g.ell(8, 4, 3.8, 0.7, d); g.ell(2.4, 5, 1.3, 1.7, [154, 240, 224]); g.set(2, 4.6, [26, 58, 58]); g.set(2.8, 4.6, [26, 58, 58]); g.line(13, 13.4, 13, 7.6, wood); g.ell(13, 6.6, 1.5, 1.5, [180, 190, 200]); for (const [x, y] of [[13, 4.8], [11.2, 6.6], [14.8, 6.6]]) g.set(x, y, [180, 190, 200]); break;
      case 'kensei': g.ell(8, 3.2, 5.4, 1.3, [200, 170, 100]); g.tri(5, 3, 11, 3, 8, 0.6, [224, 194, 124]); g.line(3, 4.2, 13, 4.2, [150, 120, 70]); g.line(2.6, 12.8, 6, 9.6, [70, 60, 100]); g.line(13.4, 12.6, 13.8, 3.2, [220, 226, 240]); g.rect(12.6, 11.6, 1.6, 1.6, [40, 30, 30]); g.rect(12.4, 11.2, 2, 0.6, t); break;
      case 'druid': g.ell(8, 3.4, 3.2, 2.2, [90, 60, 40]); g.rect(4.8, 3.4, 1, 4, [90, 60, 40]); g.rect(10.2, 3.4, 1, 4, [90, 60, 40]); for (const sg of [-1, 1]) { g.line(8 + sg * 2.4, 2.2, 8 + sg * 4, 0, [210, 180, 130]); g.line(8 + sg * 3.4, 0.8, 8 + sg * 4.8, 1.4, [210, 180, 130]); } g.set(6.4, 2.4, [120, 200, 90]); g.set(9.6, 2.4, [120, 200, 90]); g.line(13, 13, 13, 7, wood); g.ell(13, 6.2, 1, 1.4, [120, 200, 90]); break;
      default: break;
    }
    g.eye(7, 4.8, [30, 20, 40]); g.eye(9.2, 4.8, [30, 20, 40]);
    return paint(16, 16, finish(g));
  }
}

/** Anime skins: a chibi figure (big head, big shiny eyes, styled hair) holding a simple version of the class weapon. */
/**
 * Skins are drawn on a 32x32 grid (twice the detail of the base classes) and shown at 64px: layered back hair, a shaded
 * head with framing locks and one of several fringes, big eyes (lash line, iris, pupil, two highlights), blush, a mouth
 * that carries the expression, a shaded outfit with collar, skirt and sleeves, the skin's signature accessories, and the
 * class weapon in hand. A: { skin, hair, style, fringe, outfit, trim, acc, eyes, extra, mouth }.
 */
function buildSkin(cls, A, frame) {
  const g = new Grid(32, 32), hair = rgb(A.hair), hd = darken(hair, 0.3), hdd = darken(hair, 0.5), hl = lighten(hair, 0.4), o = rgb(A.outfit), od = darken(o, 0.28), ol = lighten(o, 0.18), t = rgb(A.trim), td = darken(t, 0.25), acc = rgb(A.acc), eye = rgb(A.eyes);
  const sk = A.skin ? rgb(A.skin) : [246, 214, 186], skd = darken(sk, 0.12), blush = mixc(sk, [255, 120, 140], 0.35), white = [255, 255, 255], ink = [40, 26, 40], boot = [52, 40, 46], step = frame === 1;
  const wpn = CLASSES[cls].weapon, wood = [140, 100, 60], woodd = [96, 66, 40], steel = [214, 222, 236], steeld = [150, 160, 180], X = A.extra, longish = ['long', 'hiplong', 'twintails', 'ponytail'].includes(A.style);
  /* ---- behind the body: long hair, tails, the fox tail ---- */
  if (A.style === 'long') { g.rect(8.6, 9, 14.8, 12.4, hd); g.ell(16, 21.4, 7.4, 2, hd); for (const x of [10, 14, 18, 22]) g.tri(x - 1.6, 21, x + 1.6, 21, x, 23.6, hd); }
  if (A.style === 'hiplong') { g.rect(8, 9, 16, 16.6, hd); for (const x of [9.4, 13, 16.6, 20.2, 23]) g.tri(x - 1.8, 25.4, x + 1.8, 25.4, x, 28, hd); g.line(9, 11, 9, 25, hair); g.line(23, 11, 23, 25, hair); }
  if (A.style === 'twintails') { for (const s of [-1, 1]) { const cx = 16 + s * 10.4; g.ell(cx, 16.4, 3, 7.6, hair); g.ell(cx + s * 0.8, 17, 1.6, 6, hd); g.tri(cx - 2.6, 22, cx + 2.6, 22, cx + s * 1.4, 27, hair); g.set(cx - s, 11, hl); g.set(cx - s, 12, hl); g.ell(16 + s * 8.4, 9.6, 1.6, 1.4, acc); } }
  if (A.style === 'ponytail') { g.ell(24.6, 8, 2.8, 2.4, hair); g.ell(26.6, 14, 2.6, 6.6, hair); g.ell(27.2, 14.6, 1.2, 5, hd); g.tri(24.6, 19, 28.6, 19, 27.6, 23.4, hair); g.ell(24.2, 8.6, 1.4, 1.2, acc); }
  if (X === 'foxears') { g.ell(25.4, 25.4, 4.4, 3, hair); g.ell(28, 23.6, 2.4, 2, hair); g.ell(29.4, 22.4, 1.4, 1.2, white); }
  /* ---- legs and boots ---- */
  const ly = step ? [26.6, 27.8] : [27.4, 27.4];
  g.rect(12.6, ly[0], 2.6, 3, sk); g.rect(16.8, ly[1], 2.6, 3, sk); g.rect(12.2, ly[0] + 2, 3.4, 2.6 - (step ? 0.6 : 0), boot); g.rect(16.4, ly[1] + 2, 3.4, 2.4, boot); g.set(12.6, ly[0] + 2, lighten(boot, 0.3)); g.set(16.8, ly[1] + 2, lighten(boot, 0.3));
  /* ---- the outfit ---- */
  g.rect(10.6, 18.4, 10.8, 6.6, o); g.rect(10.6, 18.4, 1.4, 6.6, od); g.rect(20, 18.4, 1.4, 6.6, od); g.rect(12.4, 18.6, 1, 6, ol); // a shaded torso
  const skirt = (c, cd, w0 = 11, w1 = 16, y0 = 24.4, y1 = 28.2) => { for (let y = y0; y <= y1; y++) { const k = (y - y0) / (y1 - y0), w = w0 + (w1 - w0) * k; g.rect(16 - w / 2, y, w, 1, c); } for (const x of [12, 14.6, 17.4, 20]) g.line(x, y0 + 0.6, x + (x - 16) * 0.25, y1, cd); g.rect(16 - w1 / 2, y1, w1, 0.8, cd); };
  if (X === 'noble') { for (let y = 24.4; y <= 30.4; y++) { const w = 11 + (y - 24.4) * 1.3; g.rect(16 - w / 2, y, w, 1, o); } g.line(16, 19, 16, 30.4, t); for (const x of [11.4, 20.6]) g.line(x, 25, x - 1.6, 30.4, od); g.rect(8.8, 30.4, 14.4, 0.8, t); } // a floor-length gown
  else if (X === 'gothic') { skirt(od, hdd, 12, 19, 24.2, 28.6); skirt(o, od, 11, 15, 24, 26.8); for (const x of [10, 13, 16, 19, 22]) g.set(x, 28.6, acc); g.rect(10.6, 23.4, 10.8, 1, acc); for (const y of [19.6, 21, 22.4]) { g.set(15, y, acc); g.set(17, y, acc); } g.line(15, 19.6, 17, 21, acc); g.line(17, 19.6, 15, 21, acc); } // tiered gothic skirt, corset lacing
  else if (X === 'sailor') { skirt(t, td, 12, 16.6); }
  else if (X === 'tie') skirt([200, 40, 50], [150, 24, 34]); // red hakama
  else if (X === 'military') { g.rect(11, 24.4, 10, 3.2, od); g.line(16, 24.4, 16, 27.6, darken(o, 0.45)); g.rect(10.6, 23.6, 10.8, 1, [60, 44, 30]); g.set(16, 24, t); } // trousers and a belt with a gold buckle
  else if (X === 'mask' || X === 'headband' || X === 'goggles') { g.rect(11, 24.4, 10, 3.2, od); g.line(16, 24.6, 16, 27.6, darken(o, 0.45)); }
  else skirt(X === 'bow' || X === 'star' ? t : od, X === 'bow' || X === 'star' ? td : darken(od, 0.3));
  if (X === 'bow' || X === 'star') { for (let x = 9; x <= 23; x += 2) g.set(x, 28.4, white); g.ell(16, 21, 1.6, 1.4, acc); } // frills and a heart brooch
  // collars
  if (X === 'sailor') { g.tri(9.6, 18.2, 22.4, 18.2, 16, 23, rgb('#2a2a40')); g.line(10.4, 18.6, 15.6, 22.4, white); g.line(21.6, 18.6, 16.4, 22.4, white); g.tri(14.6, 21.4, 17.4, 21.4, 16, 25, [210, 40, 50]); g.ell(16, 21.4, 1.2, 0.8, [230, 60, 70]); }
  else if (X === 'military') { g.rect(13.2, 16.6, 5.6, 2.2, o); g.line(13.2, 16.6, 18.8, 16.6, t); for (const y of [19.4, 21.2, 23]) { g.set(14.4, y, t); g.set(17.6, y, t); } g.rect(9.4, 18.4, 3, 1, t); g.rect(19.6, 18.4, 3, 1, t); g.line(12, 20, 13, 24, td); }
  else if (X === 'noble') { g.rect(13.2, 17.2, 5.6, 1.6, white); for (const x of [13.6, 15.2, 16.8, 18.4]) g.set(x, 18.8, white); g.ell(16, 20.2, 1.2, 1.1, acc); g.set(15.6, 19.8, white); }
  else if (X === 'tie') { g.tri(11, 18.4, 21, 18.4, 16, 23, white); g.line(11.4, 18.6, 16, 22.6, t); g.line(20.6, 18.6, 16, 22.6, t); }
  else if (X === 'headband') { g.tri(12.4, 18.4, 19.6, 18.4, 16, 22.6, t); g.tri(13.4, 18.4, 18.6, 18.4, 16, 21.4, sk); g.rect(10.6, 23.2, 10.8, 1, acc); }
  else if (X === 'goggles') { g.line(11, 20, 21, 20, t); g.line(11, 22, 21, 22, t); g.rect(15.6, 18.6, 0.8, 6, darken(o, 0.4)); }
  else if (X === 'mask') { g.rect(10.6, 21.4, 10.8, 1.2, t); }
  else if (X === 'bigbows') { g.rect(10.6, 18.4, 10.8, 1, t); g.rect(10.6, 24.2, 10.8, 0.8, t); g.rect(15.2, 18.8, 1.6, 5.6, darken(o, 0.3)); }
  else if (X === 'gothic') { g.rect(13.4, 17.4, 5.2, 1, hdd); g.set(16, 18, acc); }
  else { g.rect(10.6, 18.4, 10.8, 1, t); if (X === 'ribbon') { g.tri(16, 20, 12.4, 18.6, 12.6, 21.8, acc); g.tri(16, 20, 19.6, 18.6, 19.4, 21.8, acc); g.ell(16, 20, 0.9, 0.9, darken(acc, 0.3)); } }
  // sleeves and hands
  for (const s of [-1, 1]) { const x = s < 0 ? 7.8 : 21.2; g.rect(x, 18.8, 3, 5.4, o); g.rect(s < 0 ? x : x + 2, 18.8, 1, 5.4, od); g.rect(x - 0.2, 23.6, 3.4, 1, X === 'military' || X === 'noble' || X === 'bigbows' ? t : od); g.ell(x + 1.5, 25.6, 1.6, 1.4, sk); }
  /* ---- the head ---- */
  g.rect(14.6, 16.8, 2.8, 2, skd); // neck
  g.ell(16, 11.6, 7.2, 6.6, sk); g.ell(16, 16.4, 4.4, 1.6, sk); g.set(9.4, 13, skd); g.set(22.6, 13, skd);
  // hair cap with an angel-ring highlight
  g.ell(16, 8.2, 8.2, 5.6, hair); g.ell(16, 6.6, 7, 3.6, hair); g.rect(8, 8, 1.6, 4, hd); g.rect(22.4, 8, 1.6, 4, hd);
  for (let x = 11; x <= 15; x++) g.set(x, 5 + Math.abs(x - 13) * 0.3, hl); g.set(18, 4.6, hl); g.set(19, 4.8, hl);
  if (A.style === 'spiky') for (const [a, b, c2] of [[8, 6, -3], [11, 3.4, -1], [15, 2.6, 0], [19, 3, 2], [23, 5.4, 4]]) g.tri(a - 2, b + 3, a + 2, b + 3, a + c2 * 0.6, b - 2.6, hair);
  if (A.style === 'buns') for (const s of [-1, 1]) { const cx = 16 + s * 6.6; g.ell(cx, 3.4, 3.6, 3.2, hair); g.ell(cx + s * 0.6, 3.8, 2.4, 2.2, hd); g.set(cx - s * 1.2, 2, hl); g.set(cx + s * 3.8, 4.6, hair); g.set(cx + s * 3.4, 1.8, hair); g.set(cx - s * 2.2, 0.4, hd); } // round buns with a few stray wisps
  // framing locks beside the face
  if (longish || A.style === 'buns') for (const s of [-1, 1]) { const x = s < 0 ? 8.4 : 21.6; g.rect(x, 9, 2, A.style === 'buns' ? 6 : 9.6, hair); g.tri(x, A.style === 'buns' ? 15 : 18.6, x + 2, A.style === 'buns' ? 15 : 18.6, x + (s < 0 ? 0.6 : 1.4), A.style === 'buns' ? 17 : 20.6, hair); g.line(x + (s < 0 ? 1.6 : 0.4), 10, x + (s < 0 ? 1.6 : 0.4), 16, hd); }
  else for (const s of [-1, 1]) { const x = s < 0 ? 8.6 : 21.4; g.rect(x, 9, 2, 5, hair); g.tri(x, 14, x + 2, 14, x + 1, 16, hair); }
  // the fringe
  const F = A.fringe || 'default';
  if (F === 'straight') { g.rect(9, 6.4, 14, 4.2, hair); g.line(9.2, 10.4, 22.8, 10.4, hd); for (const x of [11, 14, 17, 20]) g.line(x, 7.6, x, 10, hd); }
  else if (F === 'heavy') { g.rect(9, 6.4, 14, 5, hair); for (const [x, l] of [[10, 13], [12.6, 12.4], [15.4, 12], [18.4, 12.6], [21.4, 13.2]]) g.tri(x - 1.6, 11, x + 1.6, 11, x, l, hair); g.line(12, 8, 13, 11.6, hd); g.line(19, 8, 18.4, 11.8, hd); }
  else if (F === 'messy') { for (const [x, l, w] of [[9.6, 12.6, 1.8], [12.2, 10.6, 2.2], [14.8, 12, 1.6], [17.2, 9.8, 2], [19.6, 11.8, 1.8], [22, 13, 1.6]]) g.tri(x - w, 7, x + w, 7, x + (x > 16 ? -0.8 : 0.8), l, hair); g.rect(9, 6.4, 14, 1.6, hair); }
  else { g.rect(9, 6.4, 14, 2, hair); for (const [x, l] of [[9.8, 13], [12.8, 11.4], [16, 10.6], [19.2, 11.4], [22.2, 13]]) g.tri(x - 2.2, 8, x + 2.2, 8, x, l, hair); g.line(13, 8.6, 13.4, 10.6, hd); g.line(19, 8.6, 18.6, 10.6, hd); }
  // eyes: lash line, iris with a darker top, pupil and two highlights
  const ey = F === 'heavy' ? 12.4 : 12;
  for (const ex of [11, 18.6]) { g.rect(ex - 0.4, ey - 0.6, 3.6, 1, ink); g.rect(ex, ey + 0.4, 2.8, 3.4, eye); g.rect(ex, ey + 0.4, 2.8, 1, darken(eye, 0.35)); g.rect(ex, ey + 3, 2.8, 0.8, lighten(eye, 0.3)); g.rect(ex + 0.9, ey + 1.4, 1, 1.4, darken(eye, 0.6)); g.eye(ex + 0.4, ey + 1, white); g.eye(ex + 2, ey + 2.8, lighten(eye, 0.6)); g.set(ex < 16 ? ex - 0.6 : ex + 3.2, ey - 0.2, ink); }
  if (A.mouth !== 'flat') { g.set(10.2, 15.8, blush); g.set(10.8, 15.8, blush); g.set(21.2, 15.8, blush); g.set(21.8, 15.8, blush); }
  const M = A.mouth; if (M === 'grin') { g.rect(14.4, 16, 3.6, 1.2, [150, 40, 60]); g.rect(14.6, 16, 1.2, 0.6, white); g.set(18.2, 15.6, [150, 40, 60]); } else if (M === 'smug') { g.line(14.6, 16.4, 17.4, 15.8, [180, 80, 100]); g.set(17.8, 15.6, [180, 80, 100]); } else if (M === 'flat') g.line(15, 16.2, 17, 16.2, [196, 140, 140]); else { g.line(15.2, 16, 16.8, 16, [200, 100, 116]); g.set(16, 16.6, [230, 140, 150]); }
  /* ---- head accessories ---- */
  if (X === 'mask') { g.rect(9.6, 14.8, 12.8, 3.4, acc); g.line(9.6, 14.8, 22.4, 14.8, darken(acc, 0.3)); g.tri(22, 15, 27, 17.6, 22.4, 18.4, acc); }
  if (X === 'bow') { g.tri(16, 3.6, 10.4, 0.8, 10.8, 6.6, acc); g.tri(16, 3.6, 21.6, 0.8, 21.2, 6.6, acc); g.ell(16, 3.6, 1.4, 1.2, darken(acc, 0.3)); g.tri(15, 4, 13, 9, 14.6, 9, acc); g.tri(17, 4, 19, 9, 17.4, 9, acc); }
  if (X === 'ribbon') { g.tri(10, 5, 6.4, 2.6, 6.8, 7, acc); g.tri(10, 5, 12.4, 2, 12.6, 6.4, acc); g.ell(10, 5, 1, 1, darken(acc, 0.3)); }
  if (X === 'headband') { g.rect(8.4, 7.6, 15.2, 1.6, acc); g.set(16, 8.4, white); g.tri(8.6, 7.8, 4, 10.4, 5, 12, acc); g.tri(8.6, 8.6, 5.4, 13.6, 6.6, 13.8, acc); }
  if (X === 'goggles') { g.rect(8.6, 5.4, 14.8, 1.4, [60, 50, 50]); for (const cx of [12.6, 19.4]) { g.ell(cx, 6, 2.4, 2, [70, 60, 60]); g.ell(cx, 6, 1.6, 1.3, acc); g.set(cx - 0.6, 5.4, white); } }
  if (X === 'star') { for (const [a, r] of [[0, 2.6], [1.26, 2.6], [2.51, 2.6], [3.77, 2.6], [5.03, 2.6]]) g.tri(22, 5, 22 + Math.cos(a - 1.57) * r, 5 + Math.sin(a - 1.57) * r, 22 + Math.cos(a - 0.94) * 1, 5 + Math.sin(a - 0.94) * 1, [255, 230, 110]); g.ell(22, 5, 1.1, 1.1, [255, 240, 150]); }
  if (X === 'foxears') for (const s of [-1, 1]) { const cx = 16 + s * 5.6; g.tri(cx - 2.6, 4.6, cx + 2.6, 4.6, cx + s * 1.2, -0.6, hair); g.tri(cx - 1.2, 4, cx + 1.2, 4, cx + s * 0.8, 1, acc); }
  if (X === 'tie') for (const s of [-1, 1]) { g.rect(16 + s * 7.6 - 0.8, 9, 1.6, 2.4, [200, 30, 40]); g.set(16 + s * 7.6, 11.6, white); }
  if (X === 'bigbows') { g.rect(8.6, 5.2, 14.8, 1.2, white); for (const s of [-1, 1]) { const cx = 16 + s * 7.4; g.tri(cx, 5, cx - 3.6, 1.4, cx - 3.2, 8.6, acc); g.tri(cx, 5, cx + 3.6, 1.4, cx + 3.2, 8.6, acc); g.ell(cx, 5, 1.2, 1.2, darken(acc, 0.35)); g.set(cx - 2.2, 3, lighten(acc, 0.4)); g.set(cx + 2.2, 3, lighten(acc, 0.4)); } }
  if (X === 'military') { g.ell(16, 4.6, 8, 2.6, o); g.rect(8.4, 4.6, 15.2, 2.2, o); g.rect(8, 6.6, 16, 1, darken(o, 0.45)); g.line(9, 6, 23, 6, t); g.ell(16, 4.4, 1.2, 1.2, t); g.set(16, 4.4, [255, 240, 180]); }
  /* ---- the class weapon in the right hand ---- */
  if (wpn === 'bow') { for (let a = -1.2; a <= 1.2; a += 0.08) g.set(26.4 + Math.cos(a) * 2.4, 19 + Math.sin(a) * 7.4, wood); g.line(26.4, 12, 26.4, 26, white); g.set(26.4 + 2.4, 19, woodd); }
  else if (wpn === 'staff' || wpn === 'wand') { const top = wpn === 'staff' ? 9 : 14; g.line(26.4, wpn === 'staff' ? 30 : 26, 26.4, top, wood, 2); g.ell(26.4, top - 1.4, 2.2, 2.2, acc); g.ell(26.4, top - 1.4, 1.2, 1.2, lighten(acc, 0.4)); g.eye(25.6, top - 2.4, white); }
  else if (wpn === 'orb') { g.ell(26.4, 20, 3, 3, acc); g.ell(26.4, 20, 1.8, 1.8, lighten(acc, 0.3)); g.eye(25.4, 18.8, white); }
  else if (wpn === 'spear') { g.line(26.4, 31, 26.4, 4, wood, 2); g.tri(24.6, 5, 28.2, 5, 26.4, -0.2, steel); g.line(26.4, 4.6, 26.4, 1, steeld); }
  else if (wpn === 'axe') { g.line(26.4, 29, 26.4, 9, wood, 2); g.tri(26.4, 9, 31.6, 7, 31.6, 15, steel); g.line(31, 7.6, 31, 14.4, steeld); }
  else if (wpn === 'dagger') { g.line(25.6, 22, 25.6, 15.6, steel, 2); g.rect(24, 22, 4, 1.4, acc); g.rect(25.2, 23.4, 1.6, 2, woodd); }
  else if (wpn === 'katana') { for (let k = 0; k <= 18; k++) { const y = 23 - k, x = 26 + (k / 18) ** 2 * 2.4; g.set(x, y, steel); g.set(x + 0.8, y, k > 15 ? steel : steeld); } g.rect(24.4, 23.2, 4, 1.2, acc); g.rect(25.4, 24.4, 1.8, 3.4, [40, 30, 34]); g.set(25.8, 25.4, acc); g.set(25.8, 26.8, acc); }
  else { g.line(26, 24, 26, 6, steel, 2); g.line(27, 22, 27, 7, steeld); g.rect(23.8, 23.4, 5.6, 1.4, acc); g.rect(25.4, 24.8, 2, 2.6, woodd); }
  return paint(32, 32, finish(g), 2);
}
function buildAnime(cls, A, frame) {
  const g = new Grid(16, 16), hair = rgb(A.hair), hd = darken(hair, 0.28), hl = lighten(hair, 0.35), o = rgb(A.outfit), od = darken(o, 0.25), t = rgb(A.trim), acc = rgb(A.acc), eye = rgb(A.eyes);
  const sk = A.skin ? rgb(A.skin) : [246, 214, 186], boot = [54, 42, 46], step = frame === 1, wpn = CLASSES[cls].weapon, wood = [140, 100, 60], steel = [214, 222, 236], white = [255, 255, 255];
  // hair that falls behind the body
  if (A.style === 'long') { g.rect(4.2, 4, 7.6, 7.4, hd); g.tri(4.2, 11, 6, 11, 4.4, 12.6, hd); g.tri(11.8, 11, 10, 11, 11.6, 12.6, hd); }
  if (A.style === 'twintails') { g.ell(2.8, 8.4, 1.5, 3.4, hair); g.ell(13.2, 8.4, 1.5, 3.4, hair); g.set(2.6, 6, hl); g.set(13.4, 6, hl); }
  if (A.style === 'hiplong') { g.rect(4, 4, 8, 9.6, hd); g.tri(4, 13.4, 6.4, 13.4, 4.6, 14.6, hd); g.tri(12, 13.4, 9.6, 13.4, 11.4, 14.6, hd); g.line(4.4, 6, 4.4, 13, hair); g.line(11.6, 6, 11.6, 13, hair); } // long enough to reach the hips
  if (A.style === 'buns') { g.ell(4.2, 1.8, 1.8, 1.7, hair); g.ell(11.8, 1.8, 1.8, 1.7, hair); g.set(3.4, 1, hl); g.set(12.4, 1, hl); g.set(2.6, 2.6, hair); g.set(13.6, 0.6, hair); g.set(5.6, 0.2, hair); } // two messy round buns
  if (A.style === 'ponytail') { g.ell(12.4, 5.4, 1.6, 1.4, hair); g.ell(13.4, 8, 1.3, 2.8, hair); g.set(13.4, 6.8, hl); }
  // legs, outfit, arms
  g.rect(6, step ? 12.6 : 13, 1.6, 2.4, boot); g.rect(8.4, step ? 13.4 : 13, 1.6, step ? 1.6 : 2.4, boot); g.rect(6.2, 12, 1.2, 1, sk); g.rect(8.6, 12, 1.2, 1, sk);
  g.rect(5.4, 8.4, 5.2, 3.2, o); g.tri(4.8, 12.4, 11.2, 12.4, 8, 9.6, A.extra === 'tie' ? t : od); g.rect(5.4, 8.4, 5.2, 0.8, t);
  if (A.extra === 'gothic') { g.tri(3.6, 12.8, 12.4, 12.8, 8, 9, od); g.tri(4.4, 12.4, 11.6, 12.4, 8, 10, o); for (const x of [5, 7, 9, 11]) g.set(x, 12.4, acc); g.rect(5.4, 9.8, 5.2, 0.6, acc); g.set(7.4, 8.6, sk); g.set(8.4, 8.6, sk); } // layered gothic skirt, purple lacing
  if (A.extra === 'sailor') { g.rect(4.8, 10.6, 6.4, 1.6, t); for (const x of [5.4, 6.8, 8.2, 9.6]) g.line(x, 10.8, x, 12.2, darken(t, 0.25)); g.tri(5.2, 8.4, 10.8, 8.4, 8, 10, acc === t ? od : rgb('#2a2a3a')); g.tri(7.2, 9.2, 8.8, 9.2, 8, 10.8, [210, 40, 50]); } // pleated skirt, dark sailor collar, red tie
  if (A.extra === 'military') { g.rect(6.6, 7.6, 2.8, 1.2, o); g.line(6.6, 7.6, 9.4, 7.6, t); for (const y of [9.4, 10.4, 11.2]) g.set(8, y, t); g.set(5.6, 8.6, t); g.set(10.4, 8.6, t); g.rect(4.2, 8.4, 1.3, 0.5, t); g.rect(10.5, 8.4, 1.3, 0.5, t); } // high collar, gold buttons and epaulettes
  if (A.extra === 'noble') { g.tri(4.2, 12.8, 11.8, 12.8, 8, 9.4, o); g.line(8, 9.2, 8, 12.6, t); g.ell(8, 8.8, 0.7, 0.6, acc); g.rect(6.6, 7.8, 2.8, 0.8, [244, 240, 236]); g.set(5, 12.4, t); g.set(11, 12.4, t); } // a formal gown with a brooch and lace collar
  if (A.extra === 'bigbows') { g.rect(6.6, 7.6, 2.8, 0.9, t); }
  if (A.extra === 'ribbon' || A.extra === 'tie') g.tri(7, 9, 9, 9, 8, 10.6, acc);
  g.rect(4.2, 8.6, 1.3, 2.6, o); g.rect(10.5, 8.6, 1.3, 2.6, o); g.rect(4.2, 11, 1.3, 0.9, sk); g.rect(10.5, 11, 1.3, 0.9, sk);
  if (A.extra === 'scarf' || A.extra === 'mask') { g.rect(5, 7.8, 6, 1, acc); g.tri(10.4, 8, 12.8, 9.6, 10.6, 9.8, acc); }
  // the head: big and round, then the fringe
  g.ell(8, 5.2, 3.4, 3.2, sk);
  g.ell(8, 3.4, 3.8, 2.3, hair);
  if (A.fringe === 'straight') { g.rect(4.4, 3.4, 7.2, 1.6, hair); g.line(4.6, 5, 11.4, 5, hd); } // blunt, straight-cut bangs
  else if (A.fringe === 'heavy') { g.rect(4.4, 3.4, 7.2, 1.8, hair); g.tri(4.4, 5, 7.4, 5, 5.4, 6.2, hair); g.tri(8.6, 5, 11.6, 5, 10.6, 6.2, hair); } // a heavy fringe over the eyes
  else if (A.fringe === 'messy') { g.tri(4.4, 3.6, 6.4, 3.6, 4.8, 6, hair); g.tri(6, 3.6, 8.2, 3.6, 7.4, 5.6, hair); g.tri(7.8, 3.6, 9.6, 3.6, 8.4, 4.8, hair); g.tri(9.2, 3.6, 11.6, 3.6, 11.2, 5.8, hair); } // loose, uneven bangs
  else { g.tri(4.4, 3.6, 6.8, 3.6, 5, 6.2, hair); g.tri(6.4, 3.6, 9.6, 3.6, 7.8, 5.2, hair); g.tri(9.2, 3.6, 11.6, 3.6, 11, 6.2, hair); }
  g.set(6.4, 2.2, hl); g.set(7.2, 2, hl);
  if (A.style === 'spiky') { g.tri(4, 3, 6, 2, 2.6, 0.4, hair); g.tri(6.2, 2, 8.4, 2, 7, -0.2, hair); g.tri(8.2, 2, 10.4, 2, 10, -0.2, hair); g.tri(10, 2.6, 12, 3.2, 13.4, 0.8, hair); }
  if (A.style === 'short' || A.style === 'spiky') g.rect(4.6, 4, 0.8, 2, hair), g.rect(10.6, 4, 0.8, 2, hair);
  if (A.style === 'long' || A.style === 'twintails' || A.style === 'ponytail' || A.style === 'hiplong') { g.rect(4.3, 4, 1, 3.6, hair); g.rect(10.7, 4, 1, 3.6, hair); }
  if (A.style === 'buns') { g.rect(4.3, 4, 0.9, 2.2, hair); g.rect(10.8, 4, 0.9, 2.2, hair); }
  // big anime eyes with a highlight, and a small mouth
  g.rect(6, 5.2, 1.2, 1.8, eye); g.rect(8.8, 5.2, 1.2, 1.8, eye); g.eye(6, 5.2, white); g.eye(8.8, 5.2, white);
  if (A.mouth === 'grin') { g.rect(7, 7.1, 2.2, 0.6, [170, 60, 80]); g.set(9.2, 6.8, [170, 60, 80]); g.set(7.4, 7.1, white); } else if (A.mouth === 'smug') { g.line(7.2, 7.3, 8.8, 7, [190, 100, 120]); } else if (A.mouth === 'flat') g.line(7.4, 7.2, 8.6, 7.2, [200, 150, 150]); else g.set(7.6, 7.2, [200, 110, 120]);
  if (A.extra === 'mask') g.rect(5, 6.8, 6, 1.4, acc);
  // accessories
  if (A.extra === 'bow' || A.extra === 'ribbon') { g.tri(8, 1.4, 5.6, 0.2, 5.8, 2.6, acc); g.tri(8, 1.4, 10.4, 0.2, 10.2, 2.6, acc); g.set(8, 1.4, darken(acc, 0.3)); }
  if (A.extra === 'bigbows') { g.rect(4.4, 2.6, 7.2, 0.7, [250, 250, 255]); for (const s2 of [-1, 1]) { const cx = 8 + s2 * 3.6; g.tri(cx, 2.4, cx - 2, 0.6, cx - 1.8, 4, acc); g.tri(cx, 2.4, cx + 2, 0.6, cx + 1.8, 4, acc); g.set(cx, 2.4, darken(acc, 0.3)); } } // white headband with two oversized blue bows
  if (A.extra === 'military') { g.rect(4.6, 1.8, 6.8, 1, o); g.rect(5.6, 0.8, 4.8, 1.2, o); g.rect(4.4, 2.6, 7.2, 0.5, darken(o, 0.3)); g.set(8, 1.2, t); } // a peaked officer's cap
  if (A.extra === 'headband') { g.rect(4.4, 3.2, 7.2, 0.8, acc); g.tri(4.4, 3.2, 2.4, 4.6, 3, 5.4, acc); }
  if (A.extra === 'goggles') { g.rect(4.6, 2.6, 6.8, 0.8, [60, 50, 50]); g.ell(6.4, 2.8, 0.9, 0.8, acc); g.ell(9.6, 2.8, 0.9, 0.8, acc); }
  if (A.extra === 'star') { g.tri(11, 1.4, 12.6, 1.4, 11.8, 0, [255, 236, 120]); g.tri(11, 1.4, 12.6, 1.4, 11.8, 2.8, [255, 236, 120]); }
  if (A.extra === 'foxears') { g.tri(4, 2.6, 6.2, 1.6, 4, -0.2, hair); g.tri(12, 2.6, 9.8, 1.6, 12, -0.2, hair); g.set(4.6, 1, acc); g.set(11.4, 1, acc); g.ell(2.6, 11.4, 1.6, 1.1, hair); g.set(1.6, 11, acc); }
  if (A.extra === 'tie') { g.rect(4.4, 2.6, 0.8, 1.2, [200, 30, 40]); g.rect(10.8, 2.6, 0.8, 1.2, [200, 30, 40]); }
  // the class weapon, simplified, in the right hand
  if (wpn === 'bow') { for (let a = -1.2; a <= 1.2; a += 0.15) g.set(12.6 + Math.cos(a) * 1.2, 9.4 + Math.sin(a) * 3.6, wood); g.line(12.6, 6, 12.6, 12.8, white); }
  else if (wpn === 'staff' || wpn === 'wand') { g.line(12.8, wpn === 'staff' ? 15 : 12.6, 12.8, 6, wood); g.ell(12.8, 5.4, 1.2, 1.2, acc); g.eye(12.6, 5, white); }
  else if (wpn === 'orb') { g.ell(12.8, 9.6, 1.6, 1.6, acc); g.eye(12.4, 9.2, white); }
  else if (wpn === 'spear') { g.line(12.8, 15, 12.8, 2, wood); g.tri(12, 2.6, 13.6, 2.6, 12.8, 0, steel); }
  else if (wpn === 'axe') { g.line(12.8, 14, 12.8, 5, wood); g.tri(12.8, 5, 15.4, 4, 15.4, 8, steel); }
  else if (wpn === 'dagger') { g.line(12.4, 11, 12.4, 8, steel); g.rect(11.8, 11, 1.4, 0.8, acc); }
  else if (wpn === 'katana') { g.line(12.8, 11.4, 13.6, 2.6, steel); g.rect(12, 11.2, 1.8, 0.6, acc); g.rect(12.4, 11.8, 0.9, 1.6, [40, 30, 34]); }
  else { g.line(12.8, 12.4, 12.8, 3.4, steel); g.rect(11.8, 11, 2.2, 0.8, acc); }
  return paint(16, 16, finish(g));
}

/** Dungeon keys: a key whose bow (the round head) carries that dungeon's emblem in its colours. */
export const KEY_MARK = { scp: 'hazard', crypt: 'skull', hive: 'hex', sanctum: 'wave', forge: 'flame', mire: 'drop', gaol: 'bars', gloam: 'leaf', citadel: 'shield', frost: 'flake', keep: 'crown', fair: 'star', pirate: 'anchor', maze: 'acorn', abyss: 'eye', village: 'moon', prayer: 'bell', waning: 'mirror', duel: 'twins', bloomhall: 'parasol', putty: 'hole', trench: 'angler' };
/** A dungeon's emblem (the key mark), drawn at (X, Y): shared by keys and quest chests. */
function emblem(g, mk, X, Y, c, dk, hi, gold) {
  if (mk === 'skull') { g.ell(X, Y - 0.2, 1.8, 1.6, [236, 232, 216]); g.set(X - 0.8, Y - 0.2, dk); g.set(X + 0.8, Y - 0.2, dk); g.rect(X - 0.8, Y + 1.2, 1.8, 0.6, [236, 232, 216]); }
  else if (mk === 'hex') { g.ell(X, Y, 1.9, 1.9, c); g.ell(X, Y, 0.9, 0.9, hi); }
  else if (mk === 'wave') { g.line(X - 1.8, Y + 0.6, X - 0.6, Y - 0.8, hi); g.line(X - 0.6, Y - 0.8, X + 0.6, Y + 0.6, hi); g.line(X + 0.6, Y + 0.6, X + 1.8, Y - 0.8, hi); }
  else if (mk === 'flame') { g.tri(X - 1.6, Y + 1.6, X + 1.6, Y + 1.6, X, Y - 2, c); g.tri(X - 0.7, Y + 1.6, X + 0.7, Y + 1.6, X, Y - 0.4, [255, 236, 140]); }
  else if (mk === 'drop') { g.ell(X, Y + 0.6, 1.5, 1.3, c); g.tri(X - 1.2, Y, X + 1.2, Y, X, Y - 2, c); g.set(X - 0.5, Y + 0.2, hi); }
  else if (mk === 'bars') { for (const dx of [-1.2, 0, 1.2]) g.line(X + dx, Y - 1.8, X + dx, Y + 1.8, [190, 200, 220]); }
  else if (mk === 'leaf') { g.ell(X, Y, 1.2, 2, c); g.line(X, Y - 1.8, X, Y + 2, hi); }
  else if (mk === 'shield') { g.rect(X - 1.6, Y - 1.8, 3.2, 2, c); g.tri(X - 1.6, Y + 0.2, X + 1.6, Y + 0.2, X, Y + 2, c); g.line(X, Y - 1.6, X, Y + 1.4, hi); }
  else if (mk === 'flake') { for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3; g.line(X - Math.cos(a) * 1.9, Y - Math.sin(a) * 1.9, X + Math.cos(a) * 1.9, Y + Math.sin(a) * 1.9, hi); } }
  else if (mk === 'crown') { g.rect(X - 1.8, Y, 3.6, 1.4, gold); g.tri(X - 1.8, Y, X - 0.8, Y, X - 1.8, Y - 1.6, gold); g.tri(X - 0.6, Y, X + 0.6, Y, X, Y - 1.8, gold); g.tri(X + 0.8, Y, X + 1.8, Y, X + 1.8, Y - 1.6, gold); g.set(X, Y + 0.6, c); }
  else if (mk === 'star') { g.tri(X - 1.9, Y - 0.4, X + 1.9, Y - 0.4, X, Y + 1.8, hi); g.tri(X - 1.2, Y + 1.6, X + 1.2, Y + 1.6, X, Y - 2, hi); }
  else if (mk === 'anchor') { g.line(X, Y - 1.8, X, Y + 1.6, [200, 208, 224]); g.line(X - 1.2, Y - 1, X + 1.2, Y - 1, [200, 208, 224]); g.line(X - 1.8, Y + 0.6, X, Y + 1.8, [200, 208, 224]); g.line(X + 1.8, Y + 0.6, X, Y + 1.8, [200, 208, 224]); }
  else if (mk === 'acorn') { g.ell(X, Y + 0.6, 1.4, 1.4, [180, 120, 60]); g.ell(X, Y - 0.6, 1.8, 0.9, c); g.set(X, Y - 1.8, c); }
  else if (mk === 'eye') { g.ell(X, Y, 2, 1.2, [240, 230, 255]); g.ell(X, Y, 0.9, 0.9, c); g.set(X, Y, [20, 10, 30]); }
  else if (mk === 'hazard') { g.tri(X, Y - 2.2, X - 2.2, Y + 1.6, X + 2.2, Y + 1.6, [232, 192, 42]); g.rect(X - 0.3, Y - 1, 0.8, 1.6, [26, 26, 26]); g.set(X, Y + 1, [26, 26, 26]); }
  else if (mk === 'angler') { g.ell(X + 0.2, Y + 0.6, 1.9, 1.3, [40, 70, 96]); g.line(X - 0.6, Y - 0.4, X - 1.6, Y - 1.8, [80, 110, 140]); g.ell(X - 1.8, Y - 2, 0.7, 0.7, [154, 255, 216]); g.set(X - 1.2, Y + 0.8, [240, 240, 232]); }
  else if (mk === 'hole') { g.ell(X, Y + 0.5, 2.2, 1.4, [106, 78, 50]); g.ell(X, Y + 0.6, 1.3, 0.8, [26, 16, 8]); g.set(X - 1, Y - 1.2, [244, 236, 224]); g.set(X + 0.6, Y - 1.6, [244, 236, 224]); }
  else if (mk === 'parasol') { g.tri(X - 2, Y, X + 2, Y, X, Y - 1.8, [255, 138, 184]); g.line(X, Y - 1.6, X, Y + 1.9, [120, 80, 50]); g.set(X - 0.6, Y + 1.9, [120, 80, 50]); }
  else if (mk === 'twins') { g.ell(X - 1, Y, 1.1, 1.8, [90, 168, 255]); g.ell(X + 1, Y, 1.1, 1.8, [255, 90, 138]); g.set(X - 1.3, Y - 0.8, [240, 244, 255]); g.set(X + 0.7, Y - 0.8, [255, 236, 244]); }
  else if (mk === 'mirror') { g.ell(X, Y, 1.9, 1.9, [200, 150, 70]); g.ell(X, Y, 1.3, 1.3, [20, 16, 30]); g.set(X - 0.6, Y - 0.6, [255, 236, 180]); }
  else if (mk === 'bell') { g.rect(X - 1.4, Y - 0.6, 2.8, 2, [216, 160, 60]); g.ell(X, Y - 0.8, 1.4, 1, [216, 160, 60]); g.rect(X - 1.9, Y + 1.2, 3.8, 0.7, [240, 200, 100]); g.set(X, Y + 1.9, [120, 80, 30]); }
  else if (mk === 'moon') { g.ell(X, Y, 1.9, 1.9, [255, 240, 190]); g.ell(X + 0.9, Y - 0.6, 1.5, 1.5, dk); }
}
/** Quest chests: each dungeon's chest has its own lid shape, wood, bands and emblem. */
const LIDS = ['dome', 'flat', 'peak', 'dome', 'studded', 'flat', 'peak', 'studded'];
export function chestIcon(d, open = false) {
  const D = DUNGEONS[d] || {}, keys = Object.keys(DUNGEONS), idx = Math.max(0, keys.indexOf(d)), c = rgb(D.color || '#ffd34d'), dk = darken(c, 0.45), hi = lighten(c, 0.45), gold = [236, 196, 92];
  const wood = darken(lighten(rgb(D.floor || '#6b4a2a'), 0.15), 0.1), wd = darken(wood, 0.35), band = darken(c, 0.15), lid = LIDS[idx % LIDS.length], g = new Grid(12, 12);
  g.rect(1, 6, 10, 5.4, wd); g.rect(1.6, 6.4, 8.8, 4.6, wood); for (const x of [1.6, 9.4]) g.rect(x, 6.4, 1, 4.6, band); // the box, with corner bands
  if (!open) {
    if (lid === 'dome') { g.ell(6, 5.4, 5, 2.6, wd); g.ell(6, 5.6, 4.4, 2.1, wood); g.rect(1, 5.4, 10, 1, band); }
    else if (lid === 'peak') { g.tri(1, 6, 11, 6, 6, 2, wd); g.tri(2, 5.8, 10, 5.8, 6, 2.8, wood); g.rect(1, 5.4, 10, 1, band); }
    else if (lid === 'studded') { g.rect(1, 3.6, 10, 2.6, wd); g.rect(1.6, 4, 8.8, 1.8, wood); for (const x of [2.4, 4.6, 7.4, 9.6]) g.set(x, 4.8, gold); g.rect(1, 5.6, 10, 0.8, band); }
    else { g.rect(1, 4, 10, 2.2, wd); g.rect(1.6, 4.4, 8.8, 1.4, wood); g.rect(1, 5.6, 10, 0.8, band); }
  } else { g.rect(1, 2.4, 10, 2, wd); g.rect(1.6, 2.8, 8.8, 1.2, wood); g.rect(2, 5.2, 8, 1.2, [255, 236, 160]); }
  g.rect(4.2, 6.6, 3.6, 3.6, gold); g.rect(4.6, 7, 2.8, 2.8, dk); emblem(g, KEY_MARK[d] || 'star', 6, 8.4, c, dk, hi, gold); // the front plate carries the dungeon's emblem
  return paint(12, 12, finish(g), SC);
}
function keyIcon(d) {
  const D = DUNGEONS[d] || {}, c = rgb(D.color || '#ffd34d'), dk = darken(c, 0.45), hi = lighten(c, 0.45), gold = [236, 196, 92], gd = [150, 110, 40], g = new Grid(12, 12), mk = KEY_MARK[d] || 'star';
  g.line(6, 6, 6, 11.4, gold); g.line(6.6, 6, 6.6, 11.4, gd); g.rect(7, 9.4, 2, 0.9, gold); g.rect(7, 10.8, 1.6, 0.9, gold); // shaft and teeth
  g.ell(6.2, 3.6, 3.6, 3.4, gold); g.ell(6.2, 3.6, 2.8, 2.6, dk);
  const X = 6.2, Y = 3.6;
  emblem(g, mk, X, Y, c, dk, hi, gold);
  return paint(12, 12, finish(g), SC);
}

/* ---------- pets, bags, glow ---------- */
const PETS = [];
export function petSprite(sp) {
  if (PETS[sp]) return PETS[sp];
  const S = PET_SPECIES[sp];
  return (PETS[sp] = (() => {
    const g = new Grid(12, 12), b = rgb(S.c[0]), d = rgb(S.c[1]);
    g.ell(6, 8, 3.8, 3, b); g.ell(6, 5.2, 3, 2.7, b); g.ell(6, 9.6, 3, 1.5, d);
    if (sp % 2 === 0) { g.tri(3.4, 4, 4.8, 4, 3.4, 1, b); g.tri(8.6, 4, 7.2, 4, 8.6, 1, b); } else { g.ell(3.6, 3.4, 1.2, 1.2, b); g.ell(8.4, 3.4, 1.2, 1.2, b); }
    g.line(9.6, 9, 11.4, 6.4, d, 2); g.ell(6, 6.2, 1.2, 0.8, lighten(b, 0.45)); g.eye(4.8, 5, [255, 255, 255]); g.eye(7.2, 5, [255, 255, 255]); g.eye(4.8, 5.8, [20, 14, 28]); g.eye(7.2, 5.8, [20, 14, 28]);
    return paint(12, 12, finish(g));
  })());
}
const BAGS = new Map();
export function bagSprite(color, kind = '') {
  const key = color + kind, hit = BAGS.get(key); if (hit) return hit;
  return (BAGS.set(key, (() => {
    const g = new Grid(12, 12), b = color.startsWith('#') ? rgb(color) : [154, 106, 58];
    if (kind === 'pet') { // pet bag: a woven egg basket with a paw print
      const wood = [176, 128, 72]; g.line(2.4, 5, 3.4, 1.4, wood); g.line(9.6, 5, 8.6, 1.4, wood); g.line(3.4, 1.4, 8.6, 1.4, wood);
      g.rect(1.4, 5, 9.2, 5.6, wood); g.rect(1, 4.4, 10, 1.4, lighten(wood, 0.2)); for (let x = 2; x < 11; x += 2) g.line(x, 6, x, 10.2, darken(wood, 0.25));
      g.ell(6, 8, 2.4, 2, b); g.ell(6, 8.3, 1.1, 0.9, darken(b, 0.45)); g.set(4.6, 6.6, darken(b, 0.45)); g.set(6, 6.2, darken(b, 0.45)); g.set(7.4, 6.6, darken(b, 0.45));
      return paint(12, 12, finish(g));
    }
    g.ell(6, 8, 4.6, 3.6, b); g.ell(6, 4.6, 1.8, 1.4, b); g.rect(4.6, 3.6, 2.8, 1, darken(b, 0.3)); g.tri(4.6, 3.6, 3.6, 1.8, 5.8, 3.6, lighten(b, 0.1)); g.tri(7.4, 3.6, 8.4, 1.8, 6.2, 3.6, lighten(b, 0.1));
    g.ell(4.6, 7.2, 1.2, 1.6, lighten(b, 0.35)); g.line(6, 10.4, 6, 8.6, darken(b, 0.3));
    return paint(12, 12, finish(g));
  })()), BAGS.get(key));
}
const GLOWS = new Map();
export function glowSprite(col) {
  const hit = GLOWS.get(col); if (hit) return hit;
  return (GLOWS.set(col, (() => {
    const [r, g, b] = rgb(col), c = document.createElement('canvas'); c.width = 48; c.height = 48; const x = c.getContext('2d');
    const gr = x.createRadialGradient(24, 24, 1, 24, 24, 24); gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(0.35, `rgba(${r},${g},${b},0.4)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = gr; x.fillRect(0, 0, 48, 48); return c;
  })()), GLOWS.get(col));
}

/* ---------- terrain ---------- */
const tileCv = (fn) => canvas(16, 16, SC, (px) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const c = fn(x, y); if (c) px(x, y, css(c)); } });
export function groundSprite(kind, v = 0) {
  return memo(`g:${kind}:${v}`, () => {
    const r = rng(hash(kind) + v * 7919), base = { sand: [216, 198, 130], grass: [78, 154, 70], forest: [58, 122, 62], rock: [125, 125, 134], ash: [58, 47, 74] }[kind], px = new Array(256).fill(null);
    for (let i = 0; i < 256; i++) px[i] = jitter(base, r, 0.1);
    const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < 16 && y < 16) px[y * 16 + x] = c; };
    if (kind === 'sand') {
      for (const y of [3, 8, 13]) { const off = Math.floor(r() * 6); for (let x = 0; x < 8; x++) put((x + off) % 16, y + (x % 4 === 3 ? 1 : 0), darken(base, 0.12)); }
      for (let i = 0; i < 5; i++) put(Math.floor(r() * 16), Math.floor(r() * 16), darken(base, 0.28)); for (let i = 0; i < 3; i++) put(Math.floor(r() * 16), Math.floor(r() * 16), lighten(base, 0.22));
    } else if (kind === 'grass' || kind === 'forest') {
      for (let i = 0; i < 9; i++) { const x = 1 + Math.floor(r() * 14), y = 2 + Math.floor(r() * 13), c = lighten(base, 0.22 + r() * 0.12); put(x, y, c); put(x - 1, y - 1, c); put(x + 1, y - 1, c); }
      for (let i = 0; i < 6; i++) put(Math.floor(r() * 16), Math.floor(r() * 16), darken(base, 0.22));
      if (kind === 'grass' && v % 2 === 0) { const fx = 2 + Math.floor(r() * 12), fy = 2 + Math.floor(r() * 12); put(fx, fy, [255, 240, 150]); put(fx + 1, fy, [255, 255, 255]); }
      if (kind === 'forest') for (let i = 0; i < 4; i++) put(Math.floor(r() * 16), Math.floor(r() * 16), [150, 112, 60]);
    } else if (kind === 'rock') {
      for (let i = 0; i < 3; i++) { let x = Math.floor(r() * 14), y = Math.floor(r() * 14); for (let k = 0; k < 5; k++) { put(x, y, darken(base, 0.4)); x += r() < 0.5 ? 1 : 0; y += r() < 0.6 ? 1 : 0; } }
      for (let i = 0; i < 8; i++) put(Math.floor(r() * 16), Math.floor(r() * 16), lighten(base, 0.2));
    } else {
      for (let i = 0; i < 4; i++) { let x = Math.floor(r() * 14), y = Math.floor(r() * 14); for (let k = 0; k < 6; k++) { put(x, y, darken(base, 0.45)); x += r() < 0.6 ? 1 : 0; y += r() < 0.5 ? 1 : 0; } }
      for (let i = 0; i < 4; i++) put(Math.floor(r() * 16), Math.floor(r() * 16), r() < 0.5 ? [255, 120, 70] : [200, 90, 255]);
    }
    return tileCv((x, y) => px[y * 16 + x]);
  });
}
/**
 * Realm tile sets: every beacon region has its own ground and obstacle style, so you can see where one region ends
 * and the next begins. g = ground painter, base/acc = ground colours, ob/oc = obstacle painter and colour.
 */
export const TILESETS = {
  coast:   { g: 'sand',   base: [232, 206, 178], acc: [255, 150, 172], ob: 'coral',   oc: [255, 122, 152], mini: '#e8ceb2' },
  cliffs:  { g: 'chalk',  base: [184, 190, 196], acc: [112, 162, 92],  ob: 'boulder', oc: [222, 226, 234], mini: '#b8bec4' },
  orchard: { g: 'grass',  base: [86, 162, 72],   acc: [232, 72, 64],   ob: 'tree',    oc: [56, 138, 60], fruit: [232, 72, 64], mini: '#56a248' },
  warrens: { g: 'dirt',   base: [134, 106, 68],  acc: [62, 46, 30],    ob: 'mound',   oc: [112, 86, 54], mini: '#866a44' },
  meadow:  { g: 'grass',  base: [172, 148, 66],  acc: [255, 138, 58],  ob: 'tree',    oc: [224, 122, 42], mini: '#ac9442' },
  flats:   { g: 'cinder', base: [78, 68, 66],    acc: [255, 124, 52],  ob: 'stump',   oc: [44, 36, 34], mini: '#4e4442' },
  marsh:   { g: 'bog',    base: [68, 96, 60],    acc: [62, 112, 118],  ob: 'reeds',   oc: [128, 156, 72], mini: '#44603c' },
  bluffs:  { g: 'clay',   base: [178, 136, 92],  acc: [140, 100, 64],  ob: 'boulder', oc: [196, 154, 106], mini: '#b2885c' },
  thicket: { g: 'forest', base: [58, 68, 96],    acc: [186, 146, 255], ob: 'tree',    oc: [100, 72, 156], mini: '#3a4460' },
  reach:   { g: 'cobble', base: [98, 126, 102],  acc: [72, 154, 92],   ob: 'pillar',  oc: [156, 174, 156], mini: '#627e66' },
  pass:    { g: 'snow',   base: [208, 214, 226], acc: [150, 160, 178], ob: 'boulder', oc: [132, 136, 150], snow: true, mini: '#d0d6e2' },
  spire:   { g: 'slate',  base: [72, 86, 116],   acc: [132, 222, 255], ob: 'crystal', oc: [120, 210, 255], mini: '#485674' },
  throne:  { g: 'ash',    base: [78, 64, 92],    acc: [232, 228, 212], ob: 'pillar',  oc: [116, 100, 136], mini: '#4e405c' },
  magma:   { g: 'lava',   base: [58, 44, 42],    acc: [255, 112, 40],  ob: 'boulder', oc: [74, 56, 52], mini: '#3a2c2a' },
  crater:  { g: 'ash',    base: [58, 47, 74],    acc: [204, 92, 255],  ob: 'crystal', oc: [170, 98, 224], mini: '#3a2f4a' },
};
/** Beacon plaza paving per region: style (slab, brick, plank, hex, ice), slab colour, grout colour, accent. */
export const PLAZAS = {
  coast:   { st: 'slab',  c: [240, 228, 214], gr: [204, 170, 160], acc: [255, 160, 180] },
  cliffs:  { st: 'slab',  c: [214, 218, 224], gr: [150, 156, 166], acc: [120, 170, 100] },
  orchard: { st: 'brick', c: [176, 120, 92],  gr: [92, 128, 70],   acc: [232, 72, 64] },
  warrens: { st: 'plank', c: [146, 104, 64],  gr: [82, 58, 36],    acc: [60, 44, 28] },
  meadow:  { st: 'slab',  c: [222, 196, 132], gr: [170, 124, 66],  acc: [255, 150, 64] },
  flats:   { st: 'brick', c: [108, 98, 94],   gr: [58, 48, 46],    acc: [255, 124, 52] },
  marsh:   { st: 'plank', c: [118, 96, 66],   gr: [52, 70, 48],    acc: [70, 120, 120] },
  bluffs:  { st: 'brick', c: [198, 120, 82],  gr: [130, 84, 56],   acc: [230, 170, 120] },
  thicket: { st: 'hex',   c: [92, 84, 130],   gr: [50, 44, 78],    acc: [190, 150, 255] },
  reach:   { st: 'slab',  c: [150, 186, 160], gr: [72, 110, 84],   acc: [220, 240, 226] },
  pass:    { st: 'ice',   c: [200, 226, 244], gr: [150, 182, 210], acc: [255, 255, 255] },
  spire:   { st: 'hex',   c: [96, 120, 160],  gr: [48, 62, 92],    acc: [140, 226, 255] },
  throne:  { st: 'slab',  c: [216, 208, 196], gr: [110, 94, 124],  acc: [180, 150, 220] },
  magma:   { st: 'slab',  c: [40, 34, 38],    gr: [255, 100, 36],  acc: [255, 190, 90] },
  crater:  { st: 'hex',   c: [110, 80, 150],  gr: [52, 36, 74],    acc: [220, 130, 255] },
};
export const plazaMini = (id) => { const P = PLAZAS[id]; return P ? `rgb(${P.c.join(',')})` : null; };
export function plazaSprite(id, v = 0) {
  const P = PLAZAS[id]; if (!P) return floorSprite('#8d8698', v);
  return memo(`pz:${id}:${v}`, () => {
    const r = rng(hash(id) * 5 + v * 131), cols = [0, 1, 2, 3].map(() => jitter(P.c, r, 0.12)), gl = (x, y) => (x * 3 + y * 5 + v * 7) % 29 === 0;
    return tileCv((x, y) => {
      let g = false, k = 0;
      if (P.st === 'slab') { g = x % 8 === 0 || y % 8 === 0; k = (x >> 3) + 2 * (y >> 3); }
      else if (P.st === 'brick') { const o = (y >> 2) % 2 ? 4 : 0; g = y % 4 === 0 || (x + o) % 8 === 0; k = ((x + o) >> 3) + (y >> 2); }
      else if (P.st === 'plank') { g = y % 4 === 0 || (x + (y >> 2) * 5) % 16 === 0; k = y >> 2; }
      else if (P.st === 'hex') { const row = y >> 2, o = row % 2 ? 3 : 0; g = y % 4 === 0 && (x + o) % 6 < 3 || (x + o) % 6 === 0 && y % 4 !== 0; k = ((x + o) / 6 | 0) + row; }
      else { g = (x + y) % 8 === 0 && x % 2 === 0; k = (x + y) >> 3; }
      let c = g ? P.gr : jitter(cols[k & 3], r, 0.06);
      if (!g && P.st === 'plank' && (x * 7 + y) % 13 === 0) c = darken(c, 0.25);
      if (!g && P.st === 'ice' && (x - y + 16) % 9 === 0) c = lighten(c, 0.35);
      if (!g && gl(x, y)) c = P.acc;
      return c;
    });
  });
}
export function regionGround(id, v = 0) {
  const T = TILESETS[id]; if (!T) return groundSprite('grass', v);
  return memo(`rg:${id}:${v}`, () => {
    const r = rng(hash(id) + v * 7919), B = T.base, A = T.acc, px = new Array(256).fill(null);
    const put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < 16 && y < 16) px[y * 16 + x] = c; };
    const R = (n) => Math.floor(r() * n), crack = (n, len, c, dy = 0.6) => { for (let i = 0; i < n; i++) { let x = R(14), y = R(14); for (let k = 0; k < len; k++) { put(x, y, c); x += r() < 0.55 ? 1 : 0; y += r() < dy ? 1 : 0; } } };
    for (let i = 0; i < 256; i++) px[i] = jitter(B, r, 0.1);
    switch (T.g) {
      case 'sand': for (const y of [3, 8, 13]) { const o = R(6); for (let x = 0; x < 8; x++) put((x + o) % 16, y + (x % 4 === 3 ? 1 : 0), darken(B, 0.12)); } if (v % 2 === 0) { const x = 2 + R(11), y = 2 + R(11); put(x, y, A); put(x + 1, y, lighten(A, 0.3)); put(x, y + 1, darken(A, 0.2)); } break;
      case 'chalk': crack(3, 5, darken(B, 0.3)); for (let i = 0; i < 3; i++) { const x = 1 + R(14), y = 2 + R(13); put(x, y, A); put(x - 1, y - 1, A); put(x + 1, y - 1, A); } break;
      case 'grass': case 'forest': for (let i = 0; i < 9; i++) { const x = 1 + R(14), y = 2 + R(13), c = lighten(B, 0.2 + r() * 0.12); put(x, y, c); put(x - 1, y - 1, c); put(x + 1, y - 1, c); } for (let i = 0; i < 5; i++) put(R(16), R(16), darken(B, 0.22)); if (v % 2 === 0) { const x = 2 + R(12), y = 2 + R(12); put(x, y, A); put(x + 1, y, T.g === 'forest' ? lighten(A, 0.4) : [255, 250, 220]); } break;
      case 'dirt': for (let i = 0; i < 8; i++) put(R(16), R(16), r() < 0.5 ? darken(B, 0.25) : lighten(B, 0.2)); if (v === 1) { const x = 4 + R(7), y = 4 + R(7); for (let j = 0; j < 3; j++) for (let k = 0; k < 4; k++) put(x + k, y + j, A); } break;
      case 'cinder': crack(4, 6, darken(B, 0.45)); for (let i = 0; i < 3; i++) put(R(16), R(16), A); if (v % 2) crack(1, 5, A, 0.4); break;
      case 'bog': { const cx = 3 + R(10), cy = 3 + R(10), rr = 2 + R(3); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if ((x - cx) ** 2 + ((y - cy) * 1.5) ** 2 < rr * rr) put(x, y, jitter(A, r, 0.1)); for (let i = 0; i < 6; i++) put(R(16), R(16), darken(B, 0.25)); break; }
      case 'clay': for (const y of [4, 10]) for (let x = 0; x < 16; x++) put(x, y + (x % 7 === 0 ? 1 : 0), darken(B, 0.18)); for (let i = 0; i < 5; i++) put(R(16), R(16), lighten(B, 0.18)); break;
      case 'cobble': for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (y % 8 === 0 || (x + (y >> 3) * 4) % 8 === 0) put(x, y, darken(B, 0.3)); for (let i = 0; i < 4; i++) put(R(16), R(16), A); break;
      case 'snow': for (let i = 0; i < 7; i++) put(R(16), R(16), A); for (let i = 0; i < 5; i++) put(R(16), R(16), [255, 255, 255]); break;
      case 'slate': crack(3, 7, darken(B, 0.35), 0.45); for (let i = 0; i < 3; i++) put(R(16), R(16), A); break;
      case 'ash': crack(4, 6, darken(B, 0.45)); for (let i = 0; i < 3; i++) put(R(16), R(16), A); break;
      case 'lava': crack(2, 9, A, 0.5); crack(2, 4, lighten(A, 0.3)); for (let i = 0; i < 4; i++) put(R(16), R(16), darken(B, 0.35)); break;
    }
    return tileCv((x, y) => px[y * 16 + x]);
  });
}
export function regionObstacle(id, v = 0) {
  const T = TILESETS[id]; if (!T) return obstacleSprite(1, v);
  return memo(`ro:${id}:${v}`, () => {
    const g = new Grid(16, 16), r = rng(hash(id) * 3 + v * 31 + 5), C = T.oc;
    for (let i = 0; i < 14; i++) g.under.push([3 + Math.floor(r() * 10), 13 + Math.floor(r() * 3), 'rgba(0,0,0,0.28)']);
    switch (T.ob) {
      case 'tree': g.rect(7, 10, 2, 5, [96, 66, 40]); g.ell(8, 6.4, 6.4, 5.4, C); g.ell(5.4, 7.6, 3.2, 3, jitter(C, r, 0.14)); g.ell(10.6, 7.8, 3.2, 3, jitter(C, r, 0.14)); g.ell(7, 4, 3, 2.4, lighten(C, 0.24)); for (let i = 0; i < 4; i++) g.set(3 + r() * 10, 3 + r() * 7, T.fruit || lighten(C, 0.34)); break;
      case 'boulder': g.ell(8, 10, 6.2, 4.6, C); g.ell(6, 7.4, 3.8, 3.2, lighten(C, 0.12)); g.ell(11, 11, 3, 2.4, darken(C, 0.1)); g.line(7, 6, 9, 11, darken(C, 0.4)); if (T.snow) { g.ell(6, 5.6, 3.4, 1.4, [246, 248, 255]); g.ell(9, 6.4, 2.4, 1, [236, 240, 252]); } else g.eye(5.4, 6.4, lighten(C, 0.5)); if (id === 'magma') { g.line(4, 11, 7, 9, T.acc); g.line(10, 12, 12, 9, T.acc); } break;
      case 'coral': for (const [x0, a] of [[5, -0.5], [8, 0], [11, 0.5]]) { let x = x0, y = 14; for (let k = 0; k < 7; k++) { g.set(x, y, C); g.set(x + 1, y, darken(C, 0.15)); x += a + (r() - 0.5); y -= 1.3; } g.ell(x, y, 1.4, 1.2, lighten(C, 0.25)); } g.ell(8, 14, 5, 1.4, darken(C, 0.3)); break;
      case 'mound': g.ell(8, 10.5, 6.6, 4.2, C); g.ell(8, 9, 5, 3, lighten(C, 0.12)); g.ell(8, 10, 2.2, 1.6, [40, 28, 18]); g.set(4, 8, lighten(C, 0.3)); g.set(12, 9, lighten(C, 0.3)); break;
      case 'stump': g.rect(5, 6, 6, 8, C); g.rect(4, 12, 8, 2, darken(C, 0.2)); g.ell(8, 6, 3, 1.4, darken(C, 0.3)); g.set(7, 9, T.acc); g.set(9, 11, T.acc); g.line(10, 6, 13, 2, C); g.line(5, 7, 3, 4, C); break;
      case 'reeds': for (let i = 0; i < 7; i++) { const x = 3 + i * 1.6 + r(), h = 6 + r() * 6; g.line(x, 14, x + (r() - 0.5) * 2, 14 - h, i % 2 ? C : darken(C, 0.2)); if (i % 3 === 0) g.rect(x - 0.5, 14 - h, 2, 3, [126, 84, 46]); } break;
      case 'pillar': g.rect(5, 4, 6, 10, C); g.rect(4, 12, 8, 3, darken(C, 0.15)); g.rect(4, 3, 8, 2, lighten(C, 0.1)); g.line(7, 4, 7, 12, darken(C, 0.3)); g.line(10, 2, 11, 6, darken(C, 0.35)); if (id === 'reach') { g.set(6, 8, T.acc); g.set(9, 10, T.acc); } break;
      case 'crystal': g.tri(8, 0.6, 11.6, 9, 4.4, 9, C); g.tri(8, 0.6, 8, 9, 4.4, 9, lighten(C, 0.25)); g.tri(3.4, 5, 6, 12.6, 1, 12.6, darken(C, 0.2)); g.tri(12.6, 6, 15, 12.6, 10.4, 12.6, darken(C, 0.1)); g.rect(1, 12, 14, 2, darken(C, 0.4)); g.eye(7, 4, [255, 255, 255]); break;
    }
    return paint(16, 16, finish(g));
  });
}
/** Packed-earth roads that link the beacons; edge = bitmask of neighbouring non-road sides (1 N, 2 S, 4 W, 8 E) for a darker verge. */
export function roadSprite(v = 0, edge = 0) {
  return memo(`road:${v}:${edge}`, () => {
    const r = rng(4242 + v * 77), B = [156, 134, 100];
    return tileCv((x, y) => {
      let c = jitter(B, r, 0.1); if ((x * 5 + y * 3 + v) % 17 === 0) c = darken(B, 0.3); else if ((x * 7 + y * 11 + v) % 23 === 0) c = lighten(B, 0.25);
      if (((edge & 1) && y < 2) || ((edge & 2) && y > 13) || ((edge & 4) && x < 2) || ((edge & 8) && x > 13)) c = darken(c, 0.22);
      return c;
    });
  });
}
/**
 * Beacons: every region's beacon has its own monument on a shared stone plinth (16x28 grid). The glowing core uses the
 * region colour; the engine adds the pulsing ground ring. id 'landing' is the plain landing beacon.
 */
export function beaconSprite(id) {
  return memo(`bc:${id}`, () => {
    const R = REGIONS.find((r) => r.id === id), T = TILESETS[id], col = rgb(R ? R.color : '#7fe8ff'), oc = T ? T.oc : [120, 130, 150], acc = T ? T.acc : col;
    const g = new Grid(16, 28), stone = [92, 88, 104], dark = [58, 54, 70], wood = [120, 84, 50], glow = lighten(col, 0.35);
    g.rect(3, 24, 10, 3, dark); g.rect(4, 22, 8, 3, stone); // plinth
    switch (id) {
      case 'coast': for (let k = 0; k < 5; k++) g.ell(8, 20 - k * 3.4, 4.4 - k * 0.7, 2.2, k % 2 ? [255, 214, 222] : [244, 186, 200]); g.ell(8, 4, 1.6, 1.6, glow); break;
      case 'cliffs': g.rect(6, 8, 4, 14, [228, 230, 236]); g.rect(6, 12, 4, 2, [200, 70, 70]); g.rect(6, 17, 4, 2, [200, 70, 70]); g.rect(5, 5, 6, 3, dark); g.rect(6, 6, 4, 2, glow); g.tri(8, 1, 11, 5, 5, 5, [200, 70, 70]); break;
      case 'orchard': g.rect(7, 12, 2, 10, wood); g.ell(8, 9, 6, 5, oc); g.ell(6, 7, 2.6, 2.2, lighten(oc, 0.2)); g.ell(8, 10, 2, 2, glow); g.set(4, 10, T.fruit); g.set(11, 8, T.fruit); g.set(9, 6, T.fruit); break;
      case 'warrens': g.rect(7, 4, 2, 18, wood); g.rect(9, 5, 5, 4, [176, 176, 64]); g.tri(9, 9, 14, 9, 11, 11, [176, 176, 64]); g.ell(8, 15, 3, 3, darken(wood, 0.2)); g.eye(7, 14, glow); g.eye(9, 14, glow); break;
      case 'meadow': g.rect(5, 15, 6, 7, [120, 110, 100]); g.rect(4, 13, 8, 3, stone); g.tri(8, 3, 12, 13, 4, 13, [255, 140, 58]); g.tri(8, 6, 10.5, 13, 5.5, 13, [255, 214, 110]); g.ell(8, 11, 1.4, 1.4, [255, 250, 220]); break;
      case 'flats': g.tri(8, 2, 11, 22, 5, 22, [44, 38, 40]); g.line(8, 6, 8, 20, acc); g.line(7, 12, 9, 15, acc); g.eye(8, 9, glow, true); break;
      case 'marsh': g.line(8, 4, 8, 22, [128, 156, 72]); g.line(6, 22, 5, 12, [96, 130, 60]); g.line(10, 22, 11, 14, [96, 130, 60]); g.rect(6, 4, 4, 5, [70, 60, 44]); g.rect(7, 5, 2, 3, [180, 255, 170]); g.line(8, 2, 8, 4, [70, 60, 44]); break;
      case 'bluffs': g.ell(8, 14, 4.6, 8.4, oc); g.ell(7, 11, 2.4, 4, lighten(oc, 0.15)); g.eye(6, 12, [60, 40, 30]); g.eye(10, 12, [60, 40, 30]); g.line(6, 16, 10, 16, [60, 40, 30]); g.ell(8, 6, 1.6, 1.4, glow); break;
      case 'thicket': g.rect(7, 13, 2, 9, [220, 210, 230]); g.ell(8, 11, 6.4, 4, oc); g.ell(8, 10, 5, 2.6, lighten(oc, 0.25)); g.set(5, 10, acc); g.set(10, 9, acc); g.set(8, 12, acc); g.ell(8, 18, 1.4, 1.4, glow); break;
      case 'reach': g.rect(6, 6, 4, 16, oc); g.rect(5, 5, 6, 2, lighten(oc, 0.1)); for (let k = 0; k < 5; k++) g.set(6 + (k % 2) * 3, 8 + k * 3, darken(oc, 0.35)); g.ell(8, 3, 2, 2, [72, 154, 92]); g.eye(8, 3, [255, 236, 120]); break;
      case 'pass': g.tri(8, 2, 12, 22, 4, 22, [200, 230, 250]); g.tri(8, 2, 8, 22, 4, 22, [236, 248, 255]); g.tri(4, 10, 6, 22, 2, 22, [176, 210, 236]); g.tri(12, 12, 14, 22, 10, 22, [176, 210, 236]); g.eye(8, 12, glow); break;
      case 'spire': g.line(8, 2, 8, 22, [160, 170, 190]); g.rect(6, 18, 4, 4, stone); g.tri(8, 5, 11, 11, 5, 11, oc); g.tri(8, 5, 8, 11, 5, 11, lighten(oc, 0.3)); g.line(10, 2, 12, 5, [255, 255, 160]); g.line(12, 5, 10, 7, [255, 255, 160]); break;
      case 'throne': g.rect(5, 12, 6, 10, [216, 208, 196]); g.rect(4, 11, 8, 2, [236, 230, 220]); g.tri(8, 3, 10, 11, 6, 11, [200, 168, 255]); g.tri(8, 6, 9, 11, 7, 11, [240, 230, 255]); g.eye(7, 16, [60, 50, 70]); g.eye(9, 16, [60, 50, 70]); break;
      case 'magma': g.rect(5, 6, 6, 16, [52, 40, 38]); g.line(7, 7, 6, 21, acc); g.line(9, 9, 10, 20, acc); g.ell(8, 5, 3, 2, [255, 150, 60]); g.ell(8, 4, 1.4, 1, [255, 240, 160]); break;
      case 'crater': g.tri(8, 2, 12, 12, 4, 12, oc); g.tri(8, 2, 8, 12, 4, 12, lighten(oc, 0.3)); g.tri(4, 12, 12, 12, 8, 19, darken(oc, 0.2)); g.eye(8, 8, [255, 255, 255], true); g.set(3, 6, acc); g.set(13, 5, acc); break;
      default: g.rect(6, 8, 4, 14, [60, 64, 80]); g.rect(7, 3, 2, 6, col); break;
    }
    return paint(16, 28, finish(g));
  });
}
/** Enemy shots that inflict a status have their own silhouette and colour, so you can tell them apart mid-dodge. */
export const STATUS_SHOT = {
  slowed: ['#7fd6ff', 'flake'], weak: ['#b8a8d0', 'down'], sick: ['#7bdc4a', 'bubbles'], dazed: ['#ffd34d', 'star'],
  exposed: ['#ff9a5a', 'crack'], cursed: ['#c070ff', 'swirl'], incombat: ['#ff5a5a', 'swords'], petstasis: ['#9ad0ff', 'paw'], drought: ['#d8b060', 'empty'],
  quiet: ['#c06cff', 'ring'], broken: ['#b8c2d4', 'shield'], stunned: ['#d8c0ff', 'stars'], bleeding: ['#ff3a4a', 'tear'], confused: ['#ff8ad8', 'swirl'], paralyzed: ['#fff26a', 'bolt'],
};
export function statusShotSprite(st) {
  return memo(`ss:${st}`, () => {
    const [hex, sh] = STATUS_SHOT[st] || ['#ff6a6a', 'star'], c = rgb(hex), hi = lighten(c, 0.6), dk = darken(c, 0.35), g = new Grid(15, 15);
    if (sh === 'flake') { for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; g.line(7, 7, 7 + Math.cos(a) * 6, 7 + Math.sin(a) * 6, c, 2); g.set(7 + Math.cos(a) * 4 + Math.cos(a + 1) * 1.5, 7 + Math.sin(a) * 4 + Math.sin(a + 1) * 1.5, hi); } g.ell(7, 7, 2, 2, hi); }
    else if (sh === 'down') { g.tri(1, 3, 13, 3, 7, 13, c); g.tri(4, 5, 10, 5, 7, 10, dk); g.set(7, 6, hi); }
    else if (sh === 'bubbles') { g.ell(7, 8, 4.6, 4.6, c); g.ell(3.4, 4, 2.4, 2.4, c); g.ell(11, 4.4, 2, 2, c); g.ell(6, 7, 1.6, 1.6, hi); g.set(3, 3, hi); }
    else if (sh === 'star') { for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5, b1 = a + Math.PI / 5, b2 = a - Math.PI / 5; g.tri(7 + Math.cos(a) * 7, 7 + Math.sin(a) * 7, 7 + Math.cos(b1) * 3, 7 + Math.sin(b1) * 3, 7 + Math.cos(b2) * 3, 7 + Math.sin(b2) * 3, c); } g.ell(7, 7, 3, 3, c); g.ell(7, 7, 1.4, 1.4, hi); }
    else if (sh === 'ring') { g.ell(7, 7, 6.4, 6.4, c); g.ell(7, 7, 3.6, 3.6, null); g.line(3, 11, 11, 3, hi, 2); }
    else if (sh === 'tear') { g.ell(7, 9, 4.6, 4.6, c); g.tri(7, 0.6, 11, 7, 3, 7, c); g.ell(5.6, 8.4, 1.4, 1.8, hi); }
    else if (sh === 'stars') { g.ell(7, 8, 6, 5.4, c); for (const [x, y] of [[4, 5], [10, 5], [7, 11]]) { g.set(x, y, hi); g.set(x - 1, y, hi); g.set(x + 1, y, hi); g.set(x, y - 1, hi); g.set(x, y + 1, hi); } }
    else if (sh === 'shield') { g.rect(2, 1, 11, 7, c); g.tri(2, 7, 13, 7, 7.5, 14, c); g.line(8, 1, 6, 6, [40, 30, 40], 2); g.line(6, 6, 9, 9, [40, 30, 40], 2); g.line(9, 9, 7, 13, [40, 30, 40], 2); g.set(4, 3, hi); }
    else if (sh === 'swirl') { for (let t = 0; t < 14; t += 0.15) { const r = 0.5 + t * 0.45, a = t * 0.9; g.set(7 + Math.cos(a) * r, 7 + Math.sin(a) * r, t > 10 ? hi : c); g.set(7.5 + Math.cos(a) * r, 7 + Math.sin(a) * r, c); } }
    else if (sh === 'crack') { g.ell(7, 7, 6, 6, c); g.line(7, 1, 5, 6, [40, 20, 20], 2); g.line(5, 6, 9, 8, [40, 20, 20], 2); g.line(9, 8, 7, 13, [40, 20, 20], 2); g.set(4, 4, hi); }
    else if (sh === 'swords') { g.line(2, 2, 12, 12, c, 2); g.line(12, 2, 2, 12, c, 2); g.rect(1, 10, 4, 2, dk); g.rect(10, 10, 4, 2, dk); g.set(7, 7, hi); }
    else if (sh === 'paw') { g.ell(7, 9.5, 3.6, 3, c); for (const [x, y] of [[3, 5], [6, 3], [9, 3], [12, 5]]) g.ell(x, y, 1.4, 1.6, c); g.set(6, 9, hi); g.line(1, 13, 13, 1, [40, 40, 60]); }
    else if (sh === 'empty') { g.rect(5.5, 1, 4, 2, dk); g.ell(7.5, 9, 5, 4.6, c); g.ell(7.5, 9, 3.6, 3.2, null); g.ell(7.5, 12, 3, 0.9, hi); }
    else { g.tri(9, 0, 3, 8, 8, 8, c); g.tri(7, 6, 12, 6, 5, 14, c); g.set(7, 4, hi); g.set(8, 9, hi); }
    return paint(15, 15, finish(g, { flat: true }), 2);
  });
}
/** HUD icon for a status: debuffs use the same silhouette as the bullets that inflict them; buffs have their own. */
export function statusIcon(k) {
  if (STATUS_SHOT[k]) return statusShotSprite(k);
  return memo(`si:${k}`, () => {
    const g = new Grid(15, 15), W = [255, 255, 255];
    if (k === 'berserk') { g.tri(7, 0, 13, 13, 1, 13, [255, 80, 60]); g.tri(7, 4, 10.6, 13, 3.4, 13, [255, 170, 60]); g.tri(7, 8, 9, 13, 5, 13, [255, 240, 150]); }
    else if (k === 'armored') { g.rect(2, 1, 11, 7, [190, 200, 216]); g.tri(2, 7, 13, 7, 7.5, 14, [190, 200, 216]); g.rect(6.5, 2, 2, 9, [120, 130, 150]); g.rect(3, 4.5, 9, 2, [120, 130, 150]); }
    else if (k === 'invis') { g.ell(7, 6, 5, 5, [190, 180, 230]); g.rect(2, 6, 10, 6, [190, 180, 230]); for (let x = 2; x < 12; x += 3) g.set(x + 1, 12, null); g.set(5, 5, [60, 50, 90]); g.set(9, 5, [60, 50, 90]); }
    else if (k === 'invuln') { g.rect(2, 1, 11, 7, [220, 230, 250]); g.tri(2, 7, 13, 7, 7.5, 14, [220, 230, 250]); g.rect(4, 3, 3, 6, [150, 200, 255]); g.rect(8, 3, 3, 6, [150, 200, 255]); g.set(7, 2, W); }
    else if (k === 'damaging') { g.rect(6, 1, 3, 9, [255, 154, 58]); g.rect(3, 9, 9, 2, [200, 120, 60]); g.rect(6.5, 11, 2, 3, [140, 90, 50]); g.set(7, 2, W); }
    else if (k === 'speedy') { g.tri(1, 2, 7, 7.5, 1, 13, [110, 230, 255]); g.tri(7, 2, 13, 7.5, 7, 13, [110, 230, 255]); g.tri(3, 5, 6, 7.5, 3, 10, W); }
    else if (k === 'healing') { g.ell(4.6, 5, 3.4, 3.4, [110, 220, 110]); g.ell(9.4, 5, 3.4, 3.4, [110, 220, 110]); g.tri(1.4, 6, 12.6, 6, 7, 13, [110, 220, 110]); g.rect(6, 4, 2, 6, W); g.rect(4, 6, 6, 2, W); }
    else if (k === 'energized') { g.ell(4.6, 5, 3.4, 3.4, [90, 150, 255]); g.ell(9.4, 5, 3.4, 3.4, [90, 150, 255]); g.tri(1.4, 6, 12.6, 6, 7, 13, [90, 150, 255]); g.rect(6, 4, 2, 6, W); g.rect(4, 6, 6, 2, W); }
    else if (k === 'inspired') { g.ell(4, 11, 2.6, 2, [255, 210, 90]); g.ell(10, 9.6, 2.6, 2, [255, 210, 90]); g.rect(5.6, 2, 1.4, 9, [255, 210, 90]); g.rect(11.6, 0.6, 1.4, 9, [255, 210, 90]); g.rect(5.6, 1, 7.4, 2, [255, 230, 140]); }
    else { g.ell(7, 7, 5, 5, [200, 200, 200]); }
    return paint(15, 15, finish(g, { flat: true }), 2);
  });
}
const WATERS = [];
export function waterSprite(frame) {
  if (WATERS[frame]) return WATERS[frame];
  return (WATERS[frame] = (() => {
    const base = [43, 106, 168], r = rng(77);
    return tileCv((x, y) => {
      let c = jitter(base, r, 0.06);
      const wave = (y + Math.floor(frame * 4 + x * 0.5)) % 8;
      if ((y === 3 || y === 11) && ((x + frame * 5) % 11) < 5) c = lighten(base, 0.3); else if (wave === 0 && (x + y) % 3 === 0) c = lighten(base, 0.12);
      if ((x * 7 + y * 5 + frame * 3) % 23 === 0) c = lighten(base, 0.6);
      return c;
    });
  })());
}
/** Forest Maze walls: a dense dark hedge of leaves; face = the tile below is open ground (darker, shadowed lower edge). */
export function hedgeSprite(v = 0, face = false) {
  return memo(`hedge:${v}:${face}`, () => {
    const r = rng(7300 + v * 29), B = [26, 62, 26], px = new Array(256).fill(null);
    for (let i = 0; i < 256; i++) px[i] = jitter(B, r, 0.18);
    for (let k = 0; k < 9; k++) { const cx = Math.floor(r() * 16), cy = Math.floor(r() * 16), c = r() < 0.5 ? [44, 96, 38] : [34, 80, 32]; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y <= 4 + r() * 2) { const X = (cx + x + 16) % 16, Y = (cy + y + 16) % 16; px[Y * 16 + X] = jitter(c, r, 0.1); } }
    for (let k = 0; k < 5; k++) px[Math.floor(r() * 256)] = [74, 140, 60];
    if (face) for (let y = 11; y < 16; y++) for (let x = 0; x < 16; x++) px[y * 16 + x] = darken(px[y * 16 + x], 0.25 + (y - 11) * 0.08);
    return tileCv((x, y) => px[y * 16 + x]);
  });
}
/** Ship deck planks: long boards with seams and nail heads. */
export function plankSprite(v = 0) {
  return memo(`plank:${v}`, () => {
    const r = rng(9100 + v * 17), B = [104, 64, 40];
    return tileCv((x, y) => {
      const row = y >> 2, off = (row * 7 + v * 3) % 16; let c = jitter(row % 2 ? B : darken(B, 0.08), r, 0.06);
      if (y % 4 === 3) c = darken(B, 0.4); else if ((x + off) % 16 === 0) c = darken(B, 0.35); else if ((x + off) % 16 === 2 && y % 4 === 1) c = [170, 150, 120];
      return c;
    });
  });
}
export function floorSprite(color, v = 0) {
  return memo(`f:${color}:${v}`, () => {
    const c = rgb(color), r = rng(hash(color) + v * 131), grout = darken(c, 0.4), slabs = [0, 1, 2, 3].map(() => jitter(c, r, 0.12));
    const cracks = new Set(); if (v % 2) { let x = 2 + Math.floor(r() * 10), y = 1 + Math.floor(r() * 4); for (let k = 0; k < 6; k++) { cracks.add(y * 16 + x); x += r() < 0.5 ? 1 : 0; y += 1; } }
    return tileCv((x, y) => {
      const sx = x < 8 ? 0 : 1, sy = y < 8 ? 0 : 1, lx = x % 8, ly = y % 8; let col = slabs[sy * 2 + sx];
      if (lx === 0 || ly === 0) return grout; if (lx === 1 || ly === 1) col = lighten(col, 0.1); if (lx === 7 || ly === 7) col = darken(col, 0.12); if (cracks.has(y * 16 + x)) col = darken(col, 0.4);
      return jitter(col, r, 0.04);
    });
  });
}
export function wallSprite(color, v = 0, face = true) {
  return memo(`wl:${color}:${v}:${face}`, () => {
    const c = lighten(rgb(color), 0.3), r = rng(hash(color) + v * 53 + (face ? 1 : 2)), mortar = darken(c, 0.45), rows = [0, 1, 2, 3].map(() => jitter(lighten(c, 0.1), r, 0.12));
    if (!face) return tileCv((x, y) => { let col = jitter(darken(c, 0.15), r, 0.05); if (y === 0 || x === 0) col = lighten(col, 0.18); if (y === 15 || x === 15) col = darken(col, 0.2); return col; });
    return tileCv((x, y) => {
      const row = Math.floor(y / 4), off = row % 2 ? 4 : 0, bx = (x + off) % 8; if (y % 4 === 3 || bx === 7) return mortar;
      let col = jitter(rows[(row + Math.floor((x + off) / 8)) % 4], r, 0.05); if (y % 4 === 0) col = lighten(col, 0.12); if (row === 0) col = lighten(col, 0.1); if (row === 3) col = darken(col, 0.18); return col;
    });
  });
}
export function obstacleSprite(zone, variant = 0) {
  return memo(`o:${zone}:${variant}`, () => {
    const g = new Grid(16, 16), r = rng(variant * 31 + zone * 7 + 5);
    for (let i = 0; i < 14; i++) g.under.push([3 + Math.floor(r() * 10), 13 + Math.floor(r() * 3), 'rgba(0,0,0,0.28)']);
    if (zone === 1 || zone === 2) {
      const c = zone === 1 ? [48, 128, 58] : [30, 96, 50];
      g.rect(7, 10, 2, 5, [96, 66, 40]); g.ell(8, 6.4, 6.4, 5.4, c); g.ell(5.4, 7.6, 3.2, 3, jitter(c, r, 0.14)); g.ell(10.6, 7.8, 3.2, 3, jitter(c, r, 0.14)); g.ell(7, 4, 3, 2.4, lighten(c, 0.24));
      for (let i = 0; i < 5; i++) g.set(3 + r() * 10, 3 + r() * 7, lighten(c, 0.34));
    } else if (zone === 4) {
      g.tri(8, 0.6, 11.6, 9, 4.4, 9, [166, 96, 220]); g.tri(8, 0.6, 8, 9, 4.4, 9, [206, 150, 255]); g.tri(3.4, 5, 6, 12.6, 1, 12.6, [120, 66, 176]); g.tri(12.6, 6, 15, 12.6, 10.4, 12.6, [138, 78, 196]); g.rect(1, 12, 14, 2, [84, 50, 130]); g.eye(7, 4, [255, 255, 255]);
    } else {
      const c = [132, 132, 140]; g.ell(8, 10, 6.2, 4.6, c); g.ell(6, 7.4, 3.8, 3.2, lighten(c, 0.12)); g.ell(11, 11, 3, 2.4, darken(c, 0.1)); g.line(7, 6, 9, 11, darken(c, 0.4)); g.eye(5.4, 6.4, [236, 236, 244]);
    }
    return paint(16, 16, finish(g));
  });
}

/* ---------- item icons (12x12, outlined and shaded) ---------- */
const AB_COL = { quiver: '#d9b86a', shield: '#cfd8e3', cloak: '#6a5a9a', helm: '#b0b8c8', skull: '#e8e4d8', rune: '#8a8698', seal: '#ffe28a', poison: '#7ad04a', trap: '#a8a090', orb: '#c8e0ff', prism: '#e8a0ff', scepter: '#d8a0ff', star: '#d8d8e8', wakizashi: '#e8e8ff', lute: '#c8884a', mace: '#9aa0a8', sheath: '#6a5a9a', sigil: '#7adc6a', core: '#ff8a3a' };
/** A katana: a long, gently curved blade, a guard and a wrapped grip. */
function katanaGlyph(g, main, acc, v) {
  for (let k = 0; k <= 8; k++) { const x = 3.2 + k * 0.9, y = 8.8 - k * 0.98 - Math.sin((k / 8) * Math.PI) * (v === 1 ? 1 : 0.7); g.set(x, y, main); g.set(x + 0.5, y + 0.4, darken(main, 0.25)); }
  g.line(3.6, 8.4, 9.6, 1.6, [255, 255, 255]); g.rect(2.2, 8.2, 2.2, 1.2, acc); g.line(0.8, 11.2, 2.6, 9.4, [60, 40, 44], 2); g.set(1.4, 10.6, acc); if (v === 2) g.set(10.6, 0.6, acc);
}
/** Ability items: one silhouette per family (main = family or unique colour, acc = accent). */
function abilityGlyph(g, ab, main, acc) {
  const W = [255, 255, 255], glass = [214, 222, 232], wood = [128, 92, 54], dk = darken(main, 0.4);
  switch (ab) {
    case 'quiver': g.rect(3.6, 3, 4.4, 8.4, main); g.rect(3.6, 3, 4.4, 1, acc); g.rect(3.6, 9.4, 4.4, 1, dk); for (const x of [4.4, 6, 7.4]) { g.line(x, 3, x - 0.4, 0.6, [240, 236, 224]); g.set(x - 0.4, 0.4, acc); } break;
    case 'shield': g.rect(2.4, 1.6, 7.2, 5, main); g.tri(2.4, 6.4, 9.6, 6.4, 6, 11, main); g.line(6, 2, 6, 9.6, acc); g.line(3, 4.6, 9, 4.6, acc); break;
    case 'cloak': g.tri(6, 1, 1, 11, 11, 11, main); g.tri(6, 2.4, 3.6, 11, 8.4, 11, dk); g.ell(6, 2.4, 1.4, 1.2, acc); break;
    case 'helm': g.rect(2.4, 5, 7.2, 4.6, main); g.ell(6, 5, 3.6, 2.6, main); g.rect(3.4, 6.4, 5.2, 1, [20, 14, 30]); g.tri(2, 4.4, 3.4, 4.4, 0.6, 0.6, [236, 228, 208]); g.tri(10, 4.4, 8.6, 4.4, 11.4, 0.6, [236, 228, 208]); g.set(6, 3, acc); break;
    case 'skull': g.ell(6, 5.4, 4, 3.8, main); g.rect(3.6, 8, 4.8, 2.4, darken(main, 0.1)); g.ell(4.4, 5.4, 1.2, 1.2, [30, 24, 36]); g.ell(7.6, 5.4, 1.2, 1.2, [30, 24, 36]); g.eye(4.4, 5.4, acc); g.eye(7.6, 5.4, acc); g.set(5, 9.4, [30, 24, 36]); g.set(7, 9.4, [30, 24, 36]); break;
    case 'rune': g.ell(6, 6.4, 4.2, 4.6, [120, 116, 134]); g.line(4.4, 3.4, 7.4, 6.4, acc); g.line(7.4, 6.4, 4.6, 9.2, acc); g.line(6, 2.6, 6, 10, main); break;
    case 'seal': g.tri(2.6, 8, 5, 8, 2.6, 11.6, acc); g.tri(9.4, 8, 7, 8, 9.4, 11.6, acc); g.ell(6, 5.6, 4.4, 4.4, main); g.ell(6, 5.6, 3.2, 3.2, darken(main, 0.15)); g.rect(5.4, 3, 1.2, 5.2, W); g.rect(3.4, 5, 5.2, 1.2, W); break;
    case 'poison': g.rect(4.8, 0.4, 2.4, 1, [176, 128, 76]); g.rect(5, 1.4, 2, 2.2, glass); g.ell(6, 7.2, 4, 3.8, glass); g.ell(6, 7.8, 3.2, 2.9, main); g.ell(6, 7.2, 1.2, 1, W); g.set(5.6, 7.2, [30, 40, 30]); g.set(6.6, 7.2, [30, 40, 30]); g.set(6, 8.6, W); g.eye(4.2, 6, W); break;
    case 'trap': g.ell(6, 8.4, 5, 2.4, dk); g.ell(6, 8, 4.2, 1.8, main); for (let k = 0; k < 5; k++) { const x = 2.4 + k * 1.8; g.tri(x - 0.7, 7.4, x + 0.7, 7.4, x, 3.8 + (k % 2), W); } g.ell(6, 8.2, 1.2, 0.8, acc); break;
    case 'orb': g.ell(6, 6, 4.4, 4.4, dk); g.ell(6, 6, 3.5, 3.5, main); g.line(3.6, 6.4, 6, 4, acc); g.line(6, 8, 8.4, 5.6, acc); g.eye(4.6, 4.4, W); g.set(1, 1.6, main); g.set(11, 10.4, main); break;
    case 'prism': g.tri(5, 1, 0.8, 10.6, 9.2, 10.6, main); g.tri(5, 3.4, 3, 9.6, 7, 9.6, lighten(main, 0.4)); g.line(7.4, 6, 11.4, 4.2, [255, 90, 100]); g.line(7.8, 7, 11.4, 6.6, [255, 220, 90]); g.line(8.2, 8, 11.4, 8.8, [90, 200, 255]); break;
    case 'scepter': g.line(2.4, 10.8, 7.4, 4, [255, 208, 96], 2); g.rect(5.8, 5.4, 1.6, 1, acc); g.ell(8.6, 3, 2.2, 2.2, main); g.eye(8, 2.4, W); g.line(10.6, 0.6, 11.6, 1.8, W); g.line(11.4, 4.6, 10.8, 5.8, W); break;
    case 'star': g.ell(6, 6, 1.8, 1.8, dk); for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) g.tri(6 - dy * 1.6, 6 + dx * 1.6, 6 + dy * 1.6, 6 - dx * 1.6, 6 + dx * 5.4, 6 + dy * 5.4, main); g.ell(6, 6, 0.8, 0.8, acc); g.set(7, 3, W); break;
    case 'wakizashi': for (let k = 0; k <= 5; k++) { const x = 3.6 + k, y = 7.6 - k - Math.sin((k / 5) * Math.PI) * 0.5; g.set(x, y, main); g.set(x + 0.5, y + 0.4, darken(main, 0.25)); } g.rect(2.4, 7.6, 2.2, 1.2, acc); g.line(0.8, 11, 2.8, 9, [60, 30, 30], 2); break;
    case 'lute': g.line(6.4, 5.2, 10.4, 1.2, [120, 80, 40], 2); g.rect(9.6, 0.4, 1.6, 1.2, acc); g.ell(4.6, 7.8, 3.6, 3.6, main); g.ell(4.6, 7.8, 2.6, 2.6, lighten(main, 0.15)); g.ell(4.6, 7.8, 1, 1, [40, 24, 16]); g.line(3.4, 9.4, 9.6, 2.2, [240, 230, 200]); break;
    case 'mace': g.line(1.6, 10.8, 6, 6.4, wood, 2); g.ell(7.8, 4.4, 2.8, 2.8, main); g.ell(7.4, 4, 1, 1, lighten(main, 0.4)); for (const [x, y] of [[7.8, 0.8], [11.2, 4.4], [7.8, 8], [4.6, 2.6], [10.4, 1.6]]) g.set(x, y, acc); break;
    case 'sheath': g.line(2.6, 10, 10.4, 2.2, main, 2); g.line(3, 10.6, 10.8, 2.8, dk); for (const k of [0.3, 0.6]) g.set(2.6 + 7.8 * k, 10 - 7.8 * k, acc); g.rect(10, 1.2, 1.6, 1.6, acc); g.line(0.6, 11.6, 2.2, 10, [60, 40, 44], 2); break;
    case 'core': g.ell(6, 6.4, 4.8, 4.8, darken(main, 0.45)); g.ell(6, 6.4, 3.9, 3.9, main); g.ell(6, 6.4, 2.6, 2.6, [255, 200, 90]); g.ell(5.6, 6, 1.3, 1.3, [255, 246, 200]); for (const [x, y] of [[6, 0.6], [1, 3], [11, 3.4], [2, 10.6], [10.4, 10.4]]) g.set(x, y, acc); g.line(4.4, 1.6, 5.4, 0.2, [255, 200, 90]); g.line(8, 1.4, 8.8, 0.4, [255, 200, 90]); break;
    case 'sigil': g.ell(6, 6, 4.6, 4.6, [110, 80, 50]); g.ell(6, 6, 3.8, 3.8, darken(main, 0.3)); g.tri(6, 2.4, 3.6, 7.6, 8.4, 7.6, main); g.ell(6, 7.4, 2.4, 1.6, main); g.line(6, 3.2, 6, 9, darken(main, 0.45)); g.set(8.6, 3.4, acc); break;
    default: g.rect(2, 1.6, 8, 8.8, dk); g.rect(2.8, 2.4, 6.8, 7.2, main); g.rect(2, 1.6, 1.2, 8.8, [44, 30, 26]); g.ell(6.4, 6, 1.8, 1.8, acc); g.eye(6.4, 6, W);
  }
}
const iconCache = {}, iconCanvases = {};
export const itemIconCanvas = (id) => { itemIcon(id); return iconCanvases[id]; };
export function itemIcon(id) {
  if (!id) return null;
  if (iconCache[id]) return iconCache[id];
  const it = item(id);
  if (it.unique) { const c = uniqueIcon(id.split('@')[0].slice(2), it); iconCanvases[id] = c; return (iconCache[id] = c.toDataURL()); }
  if (it.kind === 'key') { const c = keyIcon(it.d); iconCanvases[id] = c; return (iconCache[id] = c.toDataURL()); }
  if (it.kind === 'questchest') { const c = chestIcon(it.d); iconCanvases[id] = c; return (iconCache[id] = c.toDataURL()); }
  const tc = rgb(TIER_COLORS[it.tier ?? 0]), g = new Grid(12, 12), col = it.color ? rgb(it.color) : [200, 200, 210];
  const wood = [128, 92, 54], steel = [206, 214, 228];
  if (it.kind === 'weapon') {
    const t = it.wt;
    if (t === 'bow') { for (let a = -1.25; a <= 1.25; a += 0.12) g.set(8.6 + Math.cos(a) * 1.6 - Math.abs(a) * 0.4, 6 + Math.sin(a) * 4.6, col); g.line(8.4, 1.6, 8.4, 10.4, [236, 232, 220]); g.line(2, 6, 8.4, 6, wood); g.tri(1.4, 6, 3.4, 5, 3.4, 7, tc); }
    else if (t === 'staff' || t === 'wand') { g.line(2, 10, 8, 4, wood, 2); g.ell(8.8, 3.2, t === 'staff' ? 2.2 : 1.5, t === 'staff' ? 2.2 : 1.5, col); g.eye(8.2, 2.6, [255, 255, 255]); }
    else if (t === 'orb') { g.ell(6, 6, 4.4, 4.4, darken(col, 0.45)); g.ell(6, 6, 3.4, 3.4, col); g.eye(4.8, 4.8, [255, 255, 255]); g.eye(5.6, 4.8, [255, 255, 255]); }
    else if (t === 'spear') { g.line(1.6, 10.4, 8.6, 3.4, wood); g.tri(7.6, 1, 10.8, 1.2, 10.8, 4.4, steel); g.set(2.4, 9.6, tc); }
    else if (t === 'katana') katanaGlyph(g, col, tc, 0);
    else { g.line(2.4, 9.6, 9, 3, col, 2); g.line(2.8, 9.2, 8.6, 3.4, [255, 255, 255]); g.line(1, 7.4, 4.6, 11, wood); g.line(1.6, 8.8, 3.2, 10.4, tc); if (t === 'axe') g.ell(8.4, 3.6, 2.6, 2.4, col); if (t === 'dagger') g.line(2.6, 9.4, 5.4, 6.6, col, 2); }
  } else if (it.kind === 'ability' && AB_COL[it.ab] && it.ab !== 'spell' && it.ab !== 'tome') {
    abilityGlyph(g, it.ab, rgb(AB_COL[it.ab]), tc); g.ell(10.2, 10.2, 1.5, 1.5, darken(tc, 0.35)); g.ell(10.2, 10.2, 1, 1, tc); g.set(9.8, 9.8, [255, 255, 255]); // the gem shows the tier
  } else if (it.kind === 'ability') {
    g.rect(2.4, 1.6, 7.6, 8.8, [90, 56, 40]); g.rect(3.2, 2.4, 6.4, 7.2, tc); g.rect(2.4, 1.6, 1.4, 8.8, [60, 36, 28]); g.ell(6.6, 6, 1.4, 1.4, [255, 244, 190]); g.line(4.6, 3.6, 8.6, 3.6, [255, 255, 255]); g.line(4.6, 8.4, 8.6, 8.4, darken(tc, 0.3));
  } else if (it.kind === 'armor') {
    g.rect(2, 2, 8, 2.4, tc); g.rect(3, 3.6, 6, 6.8, tc); g.rect(0.8, 2.4, 2.4, 3.6, darken(tc, 0.1)); g.rect(8.8, 2.4, 2.4, 3.6, darken(tc, 0.1)); g.rect(5, 2, 2, 1.4, null); g.rect(3, 8, 6, 1, [236, 214, 140]); g.line(6, 4, 6, 8, lighten(tc, 0.3));
  } else if (it.kind === 'ring') {
    g.ell(6, 7, 3.8, 3.4, [226, 190, 96]); g.ell(6, 7, 2, 1.8, null); g.ell(6, 3.4, 1.6, 1.6, tc); g.eye(5.6, 3, [255, 255, 255]);
  } else if (it.kind === 'consumable' || it.kind === 'potion') {
    // every potion has its own bottle: shape, liquid colour and emblem
    const glass = [214, 222, 232], cork = [176, 128, 76], W = [255, 255, 255];
    const key = it.kind === 'consumable' ? `c${it.heal}` : it.stat;
    const P = { chp: [232, 64, 64], cmp: [72, 128, 255], hp: [214, 40, 60], mp: [60, 90, 240], atk: [236, 120, 40], def: [150, 156, 176], spd: [80, 220, 150], dex: [200, 120, 230], vit: [230, 70, 120], wis: [80, 200, 240] };
    const lc = P[key] || rgb(it.color);
    switch (key) {
      case 'chp': case 'cmp': g.rect(5, 2.6, 2, 1.6, cork); g.ell(6, 7.6, 3.4, 3.2, glass); g.ell(6, 8, 2.6, 2.4, lc); if (key === 'chp') { g.rect(5.5, 6.4, 1, 3.2, W); g.rect(4.4, 7.5, 3.2, 1, W); } else { g.eye(6, 7, W); g.set(5, 8.6, W); g.set(7, 8.6, W); } break;
      case 'hp': g.rect(5, 0.6, 2, 1.6, cork); g.rect(5, 2, 2, 1.6, glass); g.ell(4.4, 5.6, 2.6, 2.4, glass); g.ell(7.6, 5.6, 2.6, 2.4, glass); g.tri(1.8, 6, 10.2, 6, 6, 11.4, glass); g.ell(4.4, 6, 1.8, 1.6, lc); g.ell(7.6, 6, 1.8, 1.6, lc); g.tri(2.8, 6.6, 9.2, 6.6, 6, 10.2, lc); g.eye(3.8, 5.2, W); break;
      case 'mp': g.rect(5, 0.6, 2, 1.6, cork); g.rect(5.2, 2, 1.6, 2, glass); g.ell(6, 7.4, 4.2, 4, glass); g.ell(6, 7.8, 3.4, 3.2, lc); for (const [x, y] of [[6, 6], [5, 7], [6, 7], [7, 7], [6, 8], [8, 9], [4, 5]]) g.set(x, y, W); break;
      case 'atk': g.rect(5, 0.6, 2, 1.6, cork); g.rect(5.2, 2, 1.6, 2, glass); g.tri(6, 3.4, 11, 11, 1, 11, glass); g.tri(6, 5.6, 9.6, 10.4, 2.4, 10.4, lc); g.line(6, 6, 6, 9.6, W); g.line(4.8, 7, 7.2, 7, W); break;
      case 'def': g.rect(4.8, 0.6, 2.4, 1.4, cork); g.rect(2, 2, 8, 9, glass); g.rect(3, 3, 6, 7, lc); g.tri(4, 4.6, 8, 4.6, 6, 9, darken(lc, 0.3)); g.rect(4, 4, 4, 2, lighten(lc, 0.3)); break;
      case 'spd': g.rect(5.2, 0.4, 1.6, 1.4, cork); g.rect(5, 1.6, 2, 9.4, glass); g.rect(5.4, 4, 1.2, 6.6, lc); g.tri(7, 4, 11, 3, 7, 7, W); g.tri(5, 4, 1, 3, 5, 7, W); break;
      case 'dex': g.rect(5, 0.6, 2, 1.4, cork); g.line(5, 2, 9, 10, glass, 2); g.line(4, 3, 8, 11, glass, 2); g.line(5, 4, 8, 10, lc, 2); g.tri(1, 9, 4, 7, 4, 11, W); break;
      case 'vit': g.rect(4.4, 0.8, 3.2, 1.4, cork); g.rect(4, 2, 4, 2, glass); g.ell(6, 7.6, 4.8, 3.8, glass); g.ell(6, 8, 4, 3, lc); g.ell(10.4, 6.6, 1.2, 2, glass); g.eye(4.4, 7, W); g.eye(7.6, 8.6, lighten(lc, 0.4)); break;
      case 'ctofu': g.ell(6, 9.4, 5.4, 2, [200, 120, 60]); g.ell(6, 9, 4.6, 1.4, [236, 226, 210]); g.rect(2.6, 4, 6.8, 4.6, [244, 236, 214]); g.rect(2.6, 4, 6.8, 1.2, [255, 250, 236]); g.line(3, 3.2, 8.6, 3.2, [90, 140, 60]); g.set(4, 6, [220, 200, 170]); g.set(7.6, 7, [220, 200, 170]); break;
      case 'wis': g.rect(5.2, 0, 1.6, 1.2, [255, 214, 90]); g.rect(5.4, 1.2, 1.2, 3, glass); g.ell(6, 5.4, 2, 1.4, glass); g.ell(6, 8.6, 3.4, 2.6, glass); g.ell(6, 8.8, 2.6, 1.9, lc); g.eye(6, 8.6, W); g.set(6, 5.4, lc); break;
      default: g.rect(4.8, 0.8, 2.4, 2, [236, 230, 214]); g.rect(5, 2.4, 2, 2, glass); g.ell(6, 7.6, 3.8, 3.4, glass); g.ell(6, 8, 3, 2.7, lc); g.eye(4.6, 6.4, W);
    }
  } else if (it.kind === 'egg') {
    g.ell(6, 6.6, 3.6, 4.6, [244, 238, 218]); g.ell(6, 3.6, 2.4, 2.4, [244, 238, 218]); const ec = rgb(it.color); for (const [x, y] of [[4.6, 5], [7.4, 7], [5.4, 8.4], [6.6, 3.8]]) g.eye(x, y, ec);
  }
  const c = paint(12, 12, finish(g), SC); iconCanvases[id] = c;
  return (iconCache[id] = c.toDataURL());
}

/* ---------- unique item icons: a bespoke silhouette per item plus a motif from where it drops ---------- */
const MOTIF = { scp: 'hazard', trench: 'angler', putty: 'hole', bloomhall: 'parasol', duel: 'twins', waning: 'mirror', prayer: 'bell', crypt: 'skull', hive: 'hex', sanctum: 'wave', forge: 'flame', mire: 'bubble', abyss: 'eye', gaol: 'bars', gloam: 'leaf', citadel: 'shield', frost: 'flake', fair: 'star', keep: 'crown', realm: 'sun' };
function motif(g, kind, x, y, c) {
  const d = darken(c, 0.35), w = [255, 255, 255];
  switch (kind) {
    case 'skull': g.ell(x, y, 1.3, 1.2, [236, 232, 216]); g.eye(x - 0.5, y, [30, 24, 36]); g.eye(x + 0.6, y, [30, 24, 36]); break;
    case 'hex': for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.set(x + dx, y + dy, c); g.eye(x, y, w); break;
    case 'wave': g.set(x - 1, y, c); g.set(x, y - 1, c); g.set(x + 1, y, c); g.set(x + 2, y - 1, c); break;
    case 'flame': g.tri(x - 1.2, y + 1, x + 1.2, y + 1, x, y - 1.6, [255, 150, 60]); g.eye(x, y, [255, 240, 170]); break;
    case 'bubble': g.eye(x - 1, y, [150, 220, 120]); g.eye(x + 1, y - 1, [150, 220, 120]); g.eye(x, y + 1, [210, 255, 180]); break;
    case 'eye': g.ell(x, y, 1.5, 0.9, w); g.eye(x, y, [140, 40, 200]); break;
    case 'bars': for (let k = -1; k <= 1; k++) g.line(x + k, y - 1, x + k, y + 1, [150, 156, 176]); break;
    case 'leaf': g.tri(x - 1.4, y + 1, x + 1.4, y - 1.4, x + 0.6, y + 1, [120, 210, 90]); break;
    case 'shield': g.rect(x - 1, y - 1, 2.2, 1.6, c); g.set(x, y + 1, c); g.eye(x, y - 0.4, w); break;
    case 'flake': g.set(x, y, w); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.eye(x + dx, y + dy, [190, 235, 255]); break;
    case 'star': for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1], [0, 0]]) g.eye(x + dx, y + dy, dx || dy ? [255, 214, 120] : w); break;
    case 'hazard': g.tri(x, y - 1.8, x - 1.8, y + 1.2, x + 1.8, y + 1.2, [232, 192, 42]); g.set(x, y - 0.4, [26, 26, 26]); g.set(x, y + 0.6, [26, 26, 26]); break;
    case 'angler': g.ell(x, y, 1.6, 1, [40, 70, 96]); g.set(x - 1.6, y - 1.4, [154, 255, 216]); break;
    case 'hole': g.ell(x, y, 1.6, 1, [106, 78, 50]); g.ell(x, y + 0.1, 0.9, 0.5, [26, 16, 8]); break;
    case 'parasol': g.tri(x - 1.5, y, x + 1.5, y, x, y - 1.3, [255, 138, 184]); g.line(x, y, x, y + 1.4, [120, 80, 50]); break;
    case 'twins': g.ell(x - 0.8, y, 0.8, 1.3, [90, 168, 255]); g.ell(x + 0.8, y, 0.8, 1.3, [255, 90, 138]); break;
    case 'mirror': g.ell(x, y, 1.5, 1.5, [200, 150, 70]); g.ell(x, y, 0.9, 0.9, [24, 20, 36]); g.set(x - 0.6, y - 0.8, [255, 236, 180]); break;
    case 'bell': g.rect(x - 1, y - 0.6, 2, 1.6, [230, 180, 60]); g.set(x, y - 1.4, [230, 180, 60]); g.rect(x - 1.4, y + 1, 2.8, 0.6, [255, 220, 120]); break;
    case 'crown': g.rect(x - 1.5, y, 3, 1, [255, 214, 120]); g.set(x - 1.5, y - 1, [255, 214, 120]); g.set(x, y - 1, [255, 214, 120]); g.set(x + 1.5, y - 1, [255, 214, 120]); break;
    default: g.eye(x, y, [255, 236, 150]); g.eye(x - 1, y, [255, 214, 120]); g.eye(x + 1, y, [255, 214, 120]); g.eye(x, y - 1, [255, 214, 120]); g.eye(x, y + 1, [255, 214, 120]);
  }
  void d;
}
export function uniqueIcon(key, it) {
  const U = UNIQUES[key], src = U?.src || 'realm', g = new Grid(12, 12), v = hash(key) % 3, r = rng(hash(key) + 7);
  const main = rgb(U?.color || DUNGEONS[src]?.color || '#ffe9a8'), acc = rgb(DUNGEONS[src]?.color || '#ffd34d'), wood = [96, 64, 44], gold = [236, 200, 110], steel = [214, 222, 236];
  if (U?.icon === 'rod') { // a fishing rod: a long pole, a reel, a line and a float
    g.line(1.2, 11, 10.4, 0.8, wood, 1); g.line(8.4, 3, 10.4, 0.8, main); g.ell(3.4, 8.6, 1.4, 1.4, main); g.set(3.4, 8.6, [255, 255, 255]); g.line(10.6, 1, 10.6, 8.6, [230, 230, 240]); g.ell(10.6, 9.4, 1.1, 1.1, [255, 80, 70]); g.set(10.6, 8.6, [255, 255, 255]);
    return paint(12, 12, finish(g), SC);
  }
  if (U?.icon === 'gospel') { // a heavy black tome: framed panels, a dark clasp ornament, worn pages on the side
    const C = { K: [30, 26, 34], D: [52, 46, 58], F: [96, 88, 104], O: [70, 62, 78], M: [150, 144, 156], P: [214, 208, 196], Q: [160, 152, 142] };
    const M = ['............', '..KKKKKKKKK.', '.KDFFFFFFFDK', '.KDDDDDDDDDK', '.KDOODMDOODK', '.KDOOOMOOODK', '.KDDDDDDDDDK', '.KDFFFFFFFDK', '.KKKKKKKKKKK', '.KPQPQPQPQPK', '..KKKKKKKKK.', '............'];
    M.forEach((row, y) => [...row].forEach((ch, x) => { if (C[ch]) g.set(x, y, C[ch]); }));
    return paint(12, 12, finish(g, { flat: true }), SC);
  }
  if (U?.icon === 'dovepin') { // a white dove with raised wings perched on a dark hair ring (hand-placed pixels)
    const C = { W: [240, 242, 248], S: [176, 182, 200], E: [40, 40, 52], B: [150, 140, 130], R: [128, 100, 110], L: [186, 162, 168] };
    const M = ['S...........', 'WS.......SW.', '.WW.....WWS.', '..WWS..WWS..', '...WWWWW.WW.', '.S.WWWWWWWEB', 'SSWWWWWWWW..', '.S..LRRR....', '...L....R...', '...L....R...', '...R....R...', '....RRRR....'];
    M.forEach((row, y) => [...row].forEach((ch, x) => { if (C[ch]) g.set(x, y, C[ch]); }));
    return paint(12, 12, finish(g, { flat: true }), SC);
  }
  if (U?.icon === 'medal') { // a medal on a ribbon with a little fish
    g.tri(3, 0, 6, 0, 5.4, 5, [220, 60, 70]); g.tri(9, 0, 6, 0, 6.6, 5, [60, 110, 220]); g.ell(6, 7.6, 3.6, 3.6, gold); g.ell(6, 7.6, 2.6, 2.6, [255, 226, 140]); g.ell(5.6, 7.6, 1.6, 0.9, main); g.tri(7, 7.6, 8.4, 6.6, 8.4, 8.6, main); g.eye(5, 7.4, [30, 30, 40]);
    return paint(12, 12, finish(g), SC);
  }
  if (it.kind === 'weapon') {
    const t = it.wt;
    if (t === 'bow') {
      if (v === 0) { for (let a = -1.3; a <= 1.3; a += 0.1) g.set(8 + Math.cos(a) * 2.2 - Math.abs(a) * 0.8, 6 + Math.sin(a) * 4.8, main); g.set(5.4, 0.8, acc); g.set(5.4, 11, acc); }
      else if (v === 1) { for (let a = -1.2; a <= 1.2; a += 0.1) g.set(8.4 + Math.cos(a) * 1.4, 6 + Math.sin(a) * 4.6, main); g.ell(9.4, 6, 1.2, 1.2, acc); }
      else { for (let a = -1.4; a <= 1.4; a += 0.1) g.set(7.6 + Math.cos(a) * 2.6, 6 + Math.sin(a) * 5, main); for (const y of [2, 10]) g.set(10.6, y, acc); }
      g.line(7, 1.4, 7, 10.6, [240, 236, 224]); g.line(1.6, 6, 7.6, 6, gold); g.tri(0.8, 6, 2.8, 4.8, 2.8, 7.2, acc);
    } else if (t === 'staff' || t === 'wand') {
      const big = t === 'staff'; g.line(1.6, 10.6, 7.4, 4.6, wood, big ? 2 : 1); g.rect(5.6, 6, 1.6, 1, gold);
      if (v === 0) { g.ell(8.8, 3.2, 2.4, 2.4, main); g.ell(9.6, 2.6, 1.6, 1.6, null); }
      else if (v === 1) { g.tri(8, 4.4, 9.6, 0.4, 10.4, 4, main); g.tri(7, 4, 7.6, 1.4, 8.8, 4.4, acc); g.tri(9.4, 4.6, 11.4, 2.8, 10.6, 5.4, main); }
      else { g.ell(8.8, 3.2, 1.8, 1.8, main); for (const [dx, dy] of [[0, -2.6], [2.6, 0], [0, 2.6], [-2.6, 0]]) g.set(8.8 + dx, 3.2 + dy, acc); }
      g.eye(8.4, 2.8, [255, 255, 255]);
    } else if (t === 'orb') {
      g.ell(6, 6.4, 4, 4, darken(main, 0.4)); g.ell(6, 6.4, 3, 3, main);
      if (v === 0) for (const [x, y] of [[2, 2.4], [10, 2.4], [6, 11]]) g.tri(x - 0.8, y, x + 0.8, y, 6, 6.4, gold);
      else if (v === 1) { for (let a = 0; a < 6.28; a += 0.25) g.set(6 + Math.cos(a) * 5, 6.4 + Math.sin(a) * 1.6, acc); }
      else { g.ell(6, 6.4, 1.6, 1, [255, 255, 255]); g.eye(6, 6.4, darken(acc, 0.5)); }
      g.eye(4.6, 5, [255, 255, 255]);
    } else if (t === 'spear') {
      g.line(1.4, 10.6, 8, 4, wood);
      if (v === 0) { for (const o of [-1.6, 0, 1.6]) g.line(8 + o * 0.7, 4 - o * 0.7, 10.4 + o * 0.7, 1.6 - o * 0.7, steel); g.line(7, 5.2, 9.4, 2.8, main); }
      else if (v === 1) { g.tri(7.4, 1.2, 11, 0.8, 10.6, 4.6, main); g.tri(6.4, 3.6, 8.4, 5.6, 5.4, 6.4, acc); }
      else { g.tri(6.6, 2, 11, 0.6, 9.8, 5.2, main); g.line(7.4, 3.4, 10, 1.6, [255, 255, 255]); }
    } else if (t === 'katana') { katanaGlyph(g, main, acc, v);
    } else { // sword, axe, dagger
      if (t === 'axe') { g.line(1.6, 10.6, 7.6, 4.6, wood, 2); if (v === 0) { g.ell(8.4, 3.4, 2.8, 2.4, main); g.ell(5.8, 6.2, 1.6, 1.4, main); } else { g.tri(6.4, 1, 11.4, 0.4, 9.8, 7.4, main); g.ell(9.4, 3.4, 1.2, 1.2, null); } g.eye(9, 2.6, acc); }
      else if (t === 'dagger') { g.line(1.4, 10.4, 3.6, 8.2, wood, 2); g.rect(2.4, 6.8, 3, 1, gold); if (v === 0) { for (let k = 0; k < 6; k++) g.set(4 + k, 7 - k + Math.sin(k) * 0.8, main); } else { g.line(4, 7, 9.4, 1.6, main, 2); g.line(4.6, 8, 10, 3.4, acc); } }
      else { g.line(1, 7.6, 4.4, 11, wood); g.line(1.6, 8.6, 3.4, 10.4, acc);
        if (v === 0) { for (let k = 0; k < 7; k++) g.set(3 + k + (k % 2) * 0.5, 9 - k - (k % 2) * 0.5, main); g.line(3.4, 8.6, 9.6, 2.4, [255, 255, 255]); }
        else if (v === 1) { g.line(2.6, 9.4, 9.6, 2.4, main, 2); g.line(3, 8.6, 9.2, 2.4, [255, 255, 255]); g.tri(9, 1.6, 11, 0.6, 10.2, 2.8, main); }
        else { for (let k = 0; k <= 8; k++) { const x = 2.6 + k * 0.85, y = 9.4 - k * 0.95 + Math.sin(k / 2.6) * 1.4; g.set(x, y, main); g.set(x + 0.6, y, main); } }
        g.rect(1.8, 7.2, 3.4, 1, gold); }
    }
    motif(g, MOTIF[src], 3, 3, acc);
  } else if (it.kind === 'ability') {
    abilityGlyph(g, it.ab, main, acc);
    motif(g, MOTIF[src], 9.4, 9.4, acc);
  } else if (it.kind === 'armor') {
    const robe = it.at === 'robe';
    g.rect(2, 1.6, 8, 2.4, main); g.rect(robe ? 2.4 : 3, 3.4, robe ? 7.2 : 6, robe ? 7.6 : 6.8, main); g.rect(0.6, 2, 2.4, 3.8, darken(main, 0.15)); g.rect(9, 2, 2.4, 3.8, darken(main, 0.15)); g.rect(5, 1.6, 2, 1.4, null);
    if (v === 0) g.line(6, 3.6, 6, 9.6, gold); else if (v === 1) { g.line(3.4, 4, 8.6, 9.6, gold); g.line(8.6, 4, 3.4, 9.6, gold); } else g.rect(3, 8.6, 6, 1, gold);
    motif(g, MOTIF[src], 6, 6, acc);
  } else { // ring
    g.ell(6, 7.4, 3.8, 3.2, gold); g.ell(6, 7.4, 2, 1.6, null);
    if (v === 0) g.tri(6, 0.6, 8.6, 3.4, 3.4, 3.4, main); else if (v === 1) { g.ell(6, 2.8, 2.2, 2, main); g.eye(6, 2.8, [255, 255, 255]); } else { for (const [dx, dy] of [[0, -1.6], [-1.6, 0], [1.6, 0], [0, 1.4], [0, 0]]) g.eye(6 + dx, 3 + dy, main); }
    motif(g, MOTIF[src], 6, 7.4, acc);
  }
  void r;
  return paint(12, 12, finish(g), SC);
}

/* ---------- dungeon portals: each dungeon has its own gate ---------- */
const PCACHE2 = new Map();
export const PORTAL_STYLE = { scp: 'bars', maze: 'grove', pirate: 'cove', crypt: 'tomb', hive: 'hive', sanctum: 'wave', forge: 'forge', mire: 'bog', abyss: 'rift', gaol: 'bars', gloam: 'bloom', citadel: 'gate', frost: 'ice', fair: 'tent', keep: 'crown', prayer: 'shrine', waning: 'moonwell', duel: 'twinmirror', bloomhall: 'flowergate', putty: 'sinkhole', trench: 'deep' };
export function portalSprite(d) {
  if (PCACHE2.has(d)) return PCACHE2.get(d);
  const D = DUNGEONS[d], c = rgb(D.color), fl = rgb(D.floor), st = darken(rgb(D.wall), -0.1), stone = lighten(st, 0.35), g = new Grid(20, 24), dark = darken(c, 0.7), w = [255, 255, 255];
  const archIn = () => { g.rect(6, 9, 8, 13, dark); g.ell(10, 9, 4, 4.4, dark); };
  switch (PORTAL_STYLE[d]) {
    case 'grove': g.ell(10, 13, 9.4, 10.6, [40, 96, 36]); g.ell(10, 14, 6.6, 8.4, dark); for (const [x, y] of [[3, 5], [17, 6], [2, 15], [18, 14], [6, 1], [14, 2]]) g.ell(x, y, 2.6, 2.4, [70, 150, 56]); for (const [x, y, c] of [[4, 21, [255, 120, 176]], [16, 22, [255, 224, 96]], [10, 2, [200, 168, 255]]]) g.set(x, y, c); break;
    case 'cove': g.ell(10, 13, 9.4, 10, [110, 80, 52]); g.ell(10, 14, 6.6, 8, dark); for (let x = 3; x < 17; x++) g.set(x, 21 + Math.round(Math.sin(x * 0.9)), [70, 150, 220]); g.line(15, 1, 15, 9, [70, 50, 34]); g.rect(15, 1, 4.6, 3.4, [20, 20, 24]); g.set(16.6, 2, [240, 236, 226]); g.set(17.6, 2, [240, 236, 226]); g.set(17, 3, [240, 236, 226]); break;
    case 'tomb': g.rect(3, 8, 14, 15, stone); g.ell(10, 8, 7, 6.5, stone); archIn(); g.ell(10, 2.6, 1.8, 1.6, [236, 232, 216]); g.eye(9.4, 2.6, [20, 16, 24]); g.eye(10.6, 2.6, [20, 16, 24]); break;
    case 'hive': for (let y = 0; y < 24; y++) { const wd = 9 - Math.abs(y - 12) * 0.55; g.rect(10 - wd, y, wd * 2, 1, [196, 150, 40]); } for (let y = 4; y < 20; y++) { const wd = 6 - Math.abs(y - 12) * 0.55; if (wd > 0) g.rect(10 - wd, y, wd * 2, 1, dark); } for (const [x, y] of [[3, 7], [16, 7], [3, 17], [16, 17]]) g.eye(x, y, [255, 214, 90]); break;
    case 'wave': g.rect(3, 8, 14, 15, stone); g.ell(10, 8, 7, 6.5, stone); archIn(); for (let x = 3; x < 17; x++) g.set(x, 21 + Math.round(Math.sin(x)), c); g.ell(10, 2, 2, 1.2, lighten(c, 0.3)); break;
    case 'forge': g.rect(2, 6, 16, 17, [110, 70, 56]); for (let y = 8; y < 23; y += 3) for (let x = 2 + (y % 2) * 2; x < 18; x += 4) g.set(x, y, [70, 44, 36]); g.rect(6, 10, 8, 13, dark); g.tri(5, 6, 15, 6, 10, 0, [255, 140, 50]); g.tri(7, 6, 13, 6, 10, 2.4, [255, 220, 120]); break;
    case 'bog': g.ell(10, 14, 9, 9.5, [90, 110, 60]); g.ell(10, 14, 6.4, 7, dark); for (const [x, y] of [[2, 6], [17, 8], [4, 22], [16, 21]]) { g.line(x, y, x, y + 4, [110, 150, 70]); g.set(x, y - 1, [170, 120, 70]); } break;
    case 'rift': g.tri(10, 0, 18, 12, 10, 24, darken(c, 0.4)); g.tri(10, 0, 2, 12, 10, 24, darken(c, 0.4)); g.tri(10, 3, 15, 12, 10, 21, dark); g.tri(10, 3, 5, 12, 10, 21, dark); g.ell(10, 12, 2.6, 1.6, w); g.ell(10, 12, 1.2, 1.2, c); break;
    case 'bars': g.rect(3, 4, 14, 19, stone); g.rect(6, 7, 8, 16, dark); for (const x of [7, 9, 11, 13]) g.line(x, 7, x, 22, [150, 156, 176]); g.rect(5, 2, 10, 2, [90, 96, 110]); break;
    case 'bloom': g.ell(10, 13, 7, 9, dark); for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283, x = 10 + Math.cos(a) * 8, y = 13 + Math.sin(a) * 10; g.ell(x, y, 1.6, 1.6, k % 2 ? [255, 160, 200] : [140, 220, 100]); } break;
    case 'gate': g.rect(2, 6, 16, 17, stone); for (let x = 2; x < 18; x += 4) g.rect(x, 3, 2, 3, stone); g.rect(6, 11, 8, 12, dark); g.ell(10, 11, 4, 3, dark); for (let y = 11; y < 23; y += 2) g.line(6, y, 13, y, [120, 120, 140]); for (const x of [7, 10, 13]) g.line(x, 9, x, 22, [120, 120, 140]); break;
    case 'ice': g.tri(10, 0, 18, 23, 2, 23, [190, 230, 255]); g.tri(10, 5, 15, 23, 5, 23, dark); for (const x of [4, 8, 12, 16]) g.tri(x - 1, 23, x + 1, 23, x, 19, [230, 248, 255]); break;
    case 'moonwell': { const st2 = [96, 100, 128]; g.ell(10, 13, 9.4, 10.4, st2); g.ell(10, 13, 7.4, 8.4, [40, 44, 70]); g.ell(10, 13, 5.8, 6.8, dark); // a stone ring around a pool of night, with a crescent above
      g.ell(10, 15, 3.4, 4.2, lighten(c, 0.1)); g.ell(11.2, 14, 3, 3.8, dark); for (const [x, y] of [[3, 4], [17, 5], [2, 20], [18, 20], [10, 1.4]]) g.set(x, y, [255, 240, 200]); g.ell(10, 1.6, 1.4, 1.4, [240, 236, 255]); g.ell(10.8, 1.2, 1.1, 1.1, st2); break; }
    case 'shrine': { const red = [200, 40, 44], hi = [236, 96, 80]; g.rect(5, 8, 10, 15, dark); g.ell(10, 17, 3.2, 4.6, lighten(c, 0.2)); g.ell(10, 17, 1.6, 2.4, w); // a torii framing a glowing veil
      g.rect(4, 5, 2, 18, red); g.rect(14, 5, 2, 18, red); g.rect(4, 5, 1, 18, hi); g.rect(1, 3, 18, 2, red); g.rect(0, 2, 20, 1, [30, 16, 20]); g.rect(3, 7, 14, 1.2, red);
      g.line(6, 9, 14, 9, [230, 210, 150]); for (const x of [7, 10, 13]) { g.set(x, 10, w); g.set(x + 0.6, 11, w); g.set(x, 12, w); } g.ell(10, 13.6, 1.1, 1, [230, 180, 60]); g.rect(9, 0, 2, 2, [230, 180, 60]); break; }
    case 'deep': { for (let y = 0; y < 24; y++) { const wd = 9.4 - Math.abs(y - 13) * 0.25; g.rect(10 - wd, y, wd * 2, 1, [Math.max(4, 40 - y), Math.max(10, 90 - y * 3), Math.max(24, 130 - y * 4)]); } g.ell(10, 15, 5.6, 7.4, [2, 6, 14]); g.ell(10, 13, 1.4, 1.4, [154, 255, 216]); g.line(10, 13, 13, 9, [60, 90, 110]); for (const [x, y] of [[4, 5], [15, 3], [6, 20], [14, 19]]) g.set(x, y, [200, 240, 255]); break; }
    case 'sinkhole': { const cl = [184, 148, 106], dk = [26, 16, 8]; g.ell(10, 17, 9.5, 6.5, [90, 66, 42]); g.ell(10, 16.5, 8, 5, cl); g.ell(10, 17, 5.5, 3.4, dk); g.ell(10, 17.4, 3.6, 2.2, lighten(c, 0.1)); g.ell(10, 17.6, 1.8, 1.1, w); // a clay sinkhole with the portal's glow at the bottom
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; g.ell(10 + Math.cos(a) * 8.5, 16.8 + Math.sin(a) * 5.6, 1.1, 0.8, [138, 106, 74]); } for (const [x, y] of [[7, 8], [10, 5], [13, 8]]) g.ell(x, y, 1.4, 1.6, [244, 236, 224]); break; }
    case 'flowergate': { const pk = [255, 138, 184], lv = [120, 210, 110]; g.rect(4, 6, 12, 17, dark); g.ell(10, 6, 6, 4, dark); g.ell(10, 15, 3.4, 5, lighten(c, 0.15)); g.ell(10, 15, 1.6, 2.4, w); // an arch of blossoms over a pink glow, under an open parasol
      for (let k = 0; k < 14; k++) { const a = Math.PI + (k / 13) * Math.PI, x = 10 + Math.cos(a) * 7.5, y = 9 + Math.sin(a) * 6; g.ell(x, y, 1.3, 1.3, k % 3 ? pk : [255, 230, 240]); } for (const x of [2.6, 17.4]) for (let y = 10; y < 23; y += 2.4) { g.ell(x, y, 1.1, 1.1, lv); g.set(x, y - 1, pk); }
      g.tri(4, 3, 16, 3, 10, -1, pk); g.line(10, -1, 10, 3, [120, 80, 50]); break; }
    case 'twinmirror': { const fr = [200, 160, 80]; for (const [cx, col] of [[5.6, [90, 168, 255]], [14.4, [255, 90, 138]]]) { g.ell(cx, 13, 4.6, 9.4, fr); g.ell(cx, 13, 3.6, 8.4, darken(col, 0.55)); g.ell(cx, 14, 2.6, 6, col); g.ell(cx - 1, 10, 0.8, 2.2, w); } // two tall mirrors, one blue, one rose, facing each other
      g.rect(9.4, 3, 1.2, 20, fr); for (const y of [2, 12, 22]) g.ell(10, y, 1.2, 1.2, [255, 230, 150]); break; }
    case 'tent': for (let y = 2; y < 23; y++) { const wd = Math.min(9, 1 + (y - 2) * 0.7); for (let x = Math.ceil(10 - wd); x < 10 + wd; x++) g.set(x, y, Math.floor(x / 2) % 2 ? [240, 232, 216] : [200, 60, 80]); } g.rect(7, 12, 6, 11, dark); g.ell(10, 12, 3, 2, dark); g.rect(9, 0, 2, 2, [255, 214, 120]); break;
    default: g.rect(4, 7, 12, 16, [80, 50, 60]); g.tri(4, 7, 16, 7, 10, 0, [80, 50, 60]); g.rect(7, 10, 6, 13, dark); g.tri(7, 10, 13, 10, 10, 5, dark); g.rect(7, 1, 6, 1, [255, 214, 120]); for (const x of [7, 10, 13]) g.set(x, 0, [255, 214, 120]);
  }
  g.rect(1, 23, 18, 1, darken(fl, 0.2));
  const cv = paint(20, 24, finish(g)); PCACHE2.set(d, cv); return cv;
}
/** Data URLs for sprites shown in React (codex). */
const URLS = new WeakMap();
export const spriteURL = (cv) => { let u = URLS.get(cv); if (!u) { u = cv.toDataURL(); URLS.set(cv, u); } return u; };
