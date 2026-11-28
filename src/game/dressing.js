// Dungeon dressing for the standard (grid-built) dungeons: themed floor and wall tiles, wall-mounted fixtures (sconces,
// banners, chains...) and set dressing scattered through the rooms. Everything here is purely visual: nothing blocks.
// Each dungeon picks a floor pattern, a wall pattern, the fixtures that hang on its walls and the props on its floors.
const TAU = Math.PI * 2;

/** Per dungeon: floor pattern, wall pattern, wall fixtures, floor props (repeats weight the pick). */
export const DRESS = {
  crypt: { floor: 'flag', wall: 'niche', fix: ['sconce', 'cobweb', 'sconce'], props: ['coffin', 'grave', 'candles', 'skull', 'bones', 'grave', 'candles'] },
  hive: { floor: 'hex', wall: 'comb', fix: ['drip', 'drip'], props: ['honeycomb', 'amber', 'honeycomb', 'bones', 'mushroom'] },
  sanctum: { floor: 'tile', wall: 'wet', fix: ['drip', 'sconceblue'], props: ['puddle', 'coral', 'kelp', 'shell', 'brokenpillar', 'puddle'] },
  forge: { floor: 'plate', wall: 'iron', fix: ['sconce', 'chains'], props: ['anvil', 'embers', 'barrel', 'crate', 'embers', 'rock'] },
  mire: { floor: 'mud', wall: 'mossy', fix: ['vines', 'vines'], props: ['reeds', 'lilypad', 'puddle', 'mushroom', 'log', 'reeds', 'bones'] },
  gaol: { floor: 'cobble', wall: 'bars', fix: ['chains', 'sconce'], props: ['cage', 'straw', 'skull', 'bones', 'barrel', 'straw'] },
  gloam: { floor: 'moss', wall: 'roots', fix: ['vines', 'glowcap'], props: ['glowshroom', 'fern', 'glowshroom', 'flower', 'log', 'mushroom'] },
  citadel: { floor: 'checker', wall: 'blocks', fix: ['banner', 'sconce'], props: ['statue', 'brokenpillar', 'rug', 'candelabra', 'rug'] },
  frost: { floor: 'ice', wall: 'iceblock', fix: ['icicles', 'icicles'], props: ['snowdrift', 'icecrystal', 'rock', 'snowdrift', 'bones'] },
  keep: { floor: 'herring', wall: 'redbrick', fix: ['banner', 'sconce', 'sconce'], props: ['rug', 'candelabra', 'armorstand', 'skull', 'rug'] },
  abyss: { floor: 'void', wall: 'obsidian', fix: ['rune', 'rune'], props: ['runecircle', 'voidcrystal', 'tentacle', 'skull', 'voidcrystal'] },
  fair: { floor: 'plank', wall: 'tent', fix: ['lanternhang'], props: [] },
};

/* ---------------- tiles ---------------- */
const hex2 = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const shade = (h, k) => { const [r, g, b] = hex2(h), f = (c) => Math.max(0, Math.min(255, Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k)))); return `rgb(${f(r)},${f(g)},${f(b)})`; };
const CACHE = new Map();
const tile = (key, TS, draw) => { let c = CACHE.get(key); if (c) return c; c = document.createElement('canvas'); c.width = c.height = TS; const x = c.getContext('2d'), s = TS / 16; draw(x, s, (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a * s, b * s, w * s, h * s); }); CACHE.set(key, c); return c; };
/** A scattered (not lattice-like) per-tile hash, so detail tiles look random. */
const hsh = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

/** A themed floor tile. tx, ty pick variation (checker, herringbone...); v is the usual 0-3 variant. */
export function dgFloor(id, base, tx, ty, v, TS) {
  const P = DRESS[id]?.floor; if (!P) return null; const alt = (tx + ty) & 1, sp = hsh(tx, ty) % 14 === 0, key = `f:${id}:${v}:${sp}:${P === 'checker' || P === 'herring' || P === 'hex' ? alt + ':' + (ty & 1) : ''}:${TS}`; // sp: a rarer tile with a detail (crack, puddle, lava seam, rune)
  return tile(key, TS, (x, s, R) => {
    const L = shade(base, 0.08), D2 = shade(base, -0.25), D3 = shade(base, -0.45), r = rnd(v * 97 + 13 + (alt ? 7 : 0));
    R(base, 0, 0, 16, 16);
    if (P === 'flag') { R(D3, 0, 0, 16, 1); R(D3, 0, 0, 1, 16); R(D3, 0, 9, 9, 1); R(D3, 9, 0, 1, 16); R(L, 1, 1, 8, 1); R(L, 10, 1, 5, 1); if (sp) { R(D2, 3, 3, 1, 3); R(D2, 4, 6, 2, 1); R(D2, 12, 10, 2, 3); } }
    else if (P === 'hex') { // honeycomb: offset hexagonal cells
      x.strokeStyle = D3; x.lineWidth = s; const oy = ty & 1 ? 0 : 8; for (const [cx, cy] of [[4, 4 + oy - 8], [12, 4 + oy], [4, 12 + oy - 8], [12, 12 + oy - 16], [4, 20 + oy - 8]]) { x.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; x.lineTo((cx + Math.cos(a) * 4.6) * s, (cy + Math.sin(a) * 4.6) * s); } x.closePath(); x.stroke(); }
      if (sp) R(shade(base, 0.25), 5, 5, 3, 2); }
    else if (P === 'tile') { for (let a = 0; a < 16; a += 4) { R(D2, a, 0, 1, 16); R(D2, 0, a, 16, 1); } if (sp) { x.fillStyle = 'rgba(120,220,240,.22)'; x.beginPath(); x.ellipse(9 * s, 9 * s, 5 * s, 3 * s, 0, 0, TAU); x.fill(); } }
    else if (P === 'plate') { R(D3, 0, 0, 16, 1); R(D3, 0, 0, 1, 16); R(L, 1, 1, 15, 1); for (const [a, b] of [[2, 2], [13, 2], [2, 13], [13, 13]]) R(shade(base, 0.25), a, b, 1, 1); if (sp) { R('#ff6a1a', 4, 8, 8, 1); R('#ffb04a', 6, 8, 3, 1); } }
    else if (P === 'mud') { for (let k = 0; k < 5; k++) R(r() < 0.5 ? D2 : L, r() * 14, r() * 14, 2 + r() * 3, 1 + r() * 2); if (sp) R(shade('#3a8a3a', -0.2), 3, 10, 4, 2); }
    else if (P === 'cobble') { for (let b = 0; b < 16; b += 4) for (let a = (b / 4) % 2 ? 2 : 0; a < 16; a += 4) { R(D3, a, b, 4, 4); R(r() < 0.5 ? base : L, a + 0.5, b + 0.5, 3, 3); } if (sp) R('#a89a50', 3, 6, 6, 1); }
    else if (P === 'moss') { for (let k = 0; k < 6; k++) R(r() < 0.6 ? shade('#4a8a3a', -0.35) : D2, r() * 14, r() * 14, 2 + r() * 2, 1 + r() * 2); if (sp) { R('#b8f06a', 7, 7, 1, 1); R('#b8f06a', 10, 4, 1, 1); } }
    else if (P === 'checker') { R(alt ? shade(base, 0.1) : shade(base, -0.12), 0, 0, 16, 16); R(alt ? shade(base, 0.18) : shade(base, -0.04), 1, 1, 14, 1); R(shade(base, -0.3), 0, 0, 16, 0.5); R(shade(base, -0.3), 0, 0, 0.5, 16); if (sp) R(shade(base, alt ? -0.05 : -0.3), 4, 6, 6, 1); }
    else if (P === 'ice') { R(shade(base, 0.12), 0, 0, 16, 16); x.strokeStyle = 'rgba(220,245,255,.35)'; x.lineWidth = s; x.beginPath(); x.moveTo(2 * s, 14 * s); x.lineTo(7 * s, 9 * s); x.moveTo(9 * s, 6 * s); x.lineTo(13 * s, 2 * s); x.stroke(); if (sp) R('rgba(255,255,255,.35)', 4, 4, 5, 3); }
    else if (P === 'herring') { const o = ty & 1 ? 0 : 4; for (let a = -4; a < 16; a += 8) { R(alt ? L : D2, a + o, 0, 4, 8); R(alt ? D2 : L, a + o + 4, 8, 4, 8); } R(D3, 0, 8, 16, 0.5); }
    else if (P === 'void') { R(shade(base, -0.2), 0, 0, 16, 16); for (let k = 0; k < 3; k++) R('rgba(209,76,255,.25)', r() * 15, r() * 15, 1, 1); if (sp) { x.strokeStyle = 'rgba(209,76,255,.5)'; x.lineWidth = s; x.beginPath(); x.arc(8 * s, 8 * s, 4 * s, 0, TAU); x.moveTo(8 * s, 4 * s); x.lineTo(8 * s, 12 * s); x.stroke(); } }
    else if (P === 'plank') { for (let b = 0; b < 16; b += 4) { R(D2, 0, b, 16, 0.6); R(D3, ((b * 5 + v * 3) % 12) + 2, b, 0.6, 4); } }
  });
}

/** A themed wall tile; face = the wall has open floor below it (so you see its front). */
export function dgWall(id, base, v, face, TS, tx = 0, ty = 0) {
  const P = DRESS[id]?.wall; if (!P) return null; const sp = hsh(tx + 5, ty + 11) % 7 === 0;
  return tile(`w:${id}:${v}:${face}:${sp}:${TS}`, TS, (x, s, R) => {
    const top = shade(base, 0.18), L = shade(base, 0.32), D2 = shade(base, -0.3), D3 = shade(base, -0.55);
    if (!face) { R(top, 0, 0, 16, 16); R(L, 0, 0, 16, 1); R(D2, 0, 15, 16, 1); if (P === 'comb' || P === 'roots' || P === 'mossy') R(shade(base, 0.05), 3 + v * 2, 4, 4, 3); return; }
    R(top, 0, 0, 16, 4); R(L, 0, 0, 16, 1); // the wall's top edge
    const body = P === 'iceblock' ? shade(base, 0.45) : P === 'blocks' ? shade(base, 0.42) : shade(base, 0.3); R(body, 0, 4, 16, 12);
    if (P === 'niche' || P === 'redbrick' || P === 'wet' || P === 'mossy' || P === 'bars' || P === 'roots') { for (let b = 4; b < 16; b += 4) { R(D2, 0, b, 16, 0.7); const o = (b / 4) % 2 ? 4 : 0; for (let a = o; a < 16; a += 8) R(D2, a, b, 0.7, 4); } }
    if (P === 'redbrick') R('rgba(160,40,30,.25)', 0, 4, 16, 12);
    if (P === 'niche' && sp) { R(D3, 5, 6, 6, 7); R('#e8e2d0', 6.5, 8, 3, 3); R(D3, 7, 9, 0.8, 0.8); R(D3, 8.6, 9, 0.8, 0.8); } // a skull resting in a niche
    if (P === 'wet') { R('rgba(120,220,240,.35)', 3 + v * 3, 5, 1, 8); }
    if (P === 'mossy') { R(shade('#4a8a3a', -0.2), 0, 4, 16, 2); if (v % 2) R(shade('#4a8a3a', -0.1), 3, 6, 3, 3); }
    if (P === 'bars' && sp) { R(D3, 4, 6, 8, 7); for (let a = 5; a < 12; a += 2) R('#7a7a86', a, 6, 0.8, 7); }
    if (P === 'roots') { x.strokeStyle = shade('#5a3a1a', 0); x.lineWidth = s; x.beginPath(); x.moveTo((3 + v) * s, 4 * s); x.quadraticCurveTo(6 * s, 10 * s, (4 + v) * s, 16 * s); x.stroke(); }
    if (P === 'comb') { x.strokeStyle = D2; x.lineWidth = s * 0.8; for (const [cx, cy] of [[4, 8], [12, 8], [8, 14], [0, 14], [16, 14]]) { x.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; x.lineTo((cx + Math.cos(a) * 3.6) * s, (cy + Math.sin(a) * 3.6) * s); } x.closePath(); x.stroke(); } }
    if (P === 'iron') { R(D2, 0, 9, 16, 0.8); for (const a of [2, 7, 13]) R(L, a, 6, 1, 1); if (sp) { R('#ff6a1a', 6, 11, 5, 0.8); R('#ffb04a', 7, 11, 2, 0.8); } }
    if (P === 'blocks') { R(D2, 0, 9, 16, 0.6); R(D2, 8, 4, 0.6, 5); R(D2, 4, 9, 0.6, 7); R(D2, 12, 9, 0.6, 7); }
    if (P === 'iceblock') { R('rgba(255,255,255,.5)', 2, 5, 5, 1); R(shade(base, 0.2), 0, 10, 16, 0.6); R(shade(base, 0.2), 9, 4, 0.6, 6); }
    if (P === 'obsidian') { R(shade(base, 0.12), 0, 4, 16, 12); R(shade(base, 0.25), 2, 5, 1, 9); if (sp) { R('rgba(209,76,255,.8)', 7, 7, 2, 0.8); R('rgba(209,76,255,.8)', 7.6, 7, 0.8, 5); R('rgba(209,76,255,.8)', 6, 10, 4, 0.8); } }
    if (P === 'tent') { for (let a = 0; a < 16; a += 4) R(a % 8 ? '#a03040' : '#e8d8b0', a, 4, 4, 12); R('rgba(0,0,0,.2)', 0, 13, 16, 3); }
    R(D3, 0, 15, 16, 1); R('rgba(0,0,0,.25)', 0, 13, 16, 2); // a shadow at the foot of the wall
  });
}

/* ---------------- props (drawn upright at their spot, origin at their feet) ---------------- */
const R2 = (ctx, c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
const OV = (ctx, c, x, y, rx, ry, rot = 0) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fill(); };
const SH = (ctx, w = 14) => OV(ctx, 'rgba(0,0,0,.28)', 0, 2, w, w * 0.35);
const glow = (ctx, col, x, y, r, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
const flame = (ctx, x, y, T, k = 1, c = ['#ff9a2a', '#ffe08a']) => { const f = Math.sin(T * 12 + x) * 1.2; OV(ctx, c[0], x, y - 4 * k, 3 * k, (5 + f) * k); OV(ctx, c[1], x, y - 3 * k, 1.5 * k, (3 + f * 0.5) * k); };
export const DG_DECOR = {
  // wall fixtures (sit on the wall's face)
  sconce(ctx, d, T) { R2(ctx, '#2a2a2e', -3, -18, 6, 8); R2(ctx, '#4a4a52', -5, -12, 10, 3); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 'rgba(255,170,70,A)', 0, -24, 26, 0.35 + 0.08 * Math.sin(T * 9 + d.x)); ctx.globalCompositeOperation = 'source-over'; flame(ctx, 0, -18, T); },
  sconceblue(ctx, d, T) { R2(ctx, '#2a3a44', -3, -18, 6, 8); R2(ctx, '#4a5a66', -5, -12, 10, 3); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 'rgba(100,220,240,A)', 0, -24, 24, 0.35); ctx.globalCompositeOperation = 'source-over'; flame(ctx, 0, -18, T, 1, ['#3ab8d8', '#c8f8ff']); },
  banner(ctx, d) { const c = d.v === 1 ? ['#3a4ab8', '#d8c050'] : d.v === 2 ? ['#2a7a4a', '#e8e0c0'] : ['#a02a2a', '#e8c050']; R2(ctx, '#5a4a2a', -10, -34, 20, 2); R2(ctx, c[0], -8, -32, 16, 26); ctx.fillStyle = c[0]; ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(0, -1); ctx.lineTo(8, -6); ctx.fill(); R2(ctx, c[1], -1, -28, 2, 16); R2(ctx, c[1], -5, -22, 10, 2); },
  chains(ctx, d) { ctx.strokeStyle = '#6a6a76'; ctx.lineWidth = 2; for (const ox of [-6, 5]) for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(ox, -30 + k * 5, 1.6, 2.6, 0, 0, TAU); ctx.stroke(); } if (d.v) { ctx.beginPath(); ctx.arc(-6, -9, 3, 0, Math.PI); ctx.stroke(); } ctx.lineWidth = 1; },
  cobweb(ctx) { ctx.strokeStyle = 'rgba(230,230,240,.45)'; ctx.lineWidth = 1; for (let k = 0; k < 5; k++) { const a = (k / 4) * (Math.PI / 2); ctx.beginPath(); ctx.moveTo(-12, -34); ctx.lineTo(-12 + Math.cos(a) * 18, -34 + Math.sin(a) * 18); ctx.stroke(); } for (const r of [6, 11, 16]) { ctx.beginPath(); ctx.arc(-12, -34, r, 0, Math.PI / 2); ctx.stroke(); } },
  drip(ctx, d, T) { const ph = (T * 0.7 + d.x) % 1; R2(ctx, 'rgba(140,210,230,.5)', -1, -34, 2, 6); OV(ctx, 'rgba(160,230,250,.8)', 0, -28 + ph * 26, 1.4, 2); OV(ctx, `rgba(160,230,250,${0.4 * (1 - ph)})`, 0, 0, 5 * ph + 1, 2 * ph + 0.5); },
  vines(ctx, d, T) { ctx.strokeStyle = '#3a7a2a'; ctx.lineWidth = 2; for (const ox of [-6, 0, 7]) { ctx.beginPath(); ctx.moveTo(ox, -36); ctx.quadraticCurveTo(ox + Math.sin(T + ox) * 3, -24, ox - 2, -12 + (ox & 3) * 2); ctx.stroke(); OV(ctx, '#4a9a34', ox - 1, -20, 2.4, 1.6, 0.6); } ctx.lineWidth = 1; },
  glowcap(ctx, d, T) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, 'rgba(184,240,106,A)', 0, -26, 16, 0.3 + 0.1 * Math.sin(T * 2 + d.x)); ctx.globalCompositeOperation = 'source-over'; for (const [ox, oy] of [[-5, -26], [3, -30], [6, -22]]) { R2(ctx, '#d8e8c0', ox - 0.5, oy, 1, 4); OV(ctx, '#b8f06a', ox, oy, 3, 1.8); } },
  icicles(ctx) { for (const [ox, l] of [[-9, 12], [-4, 18], [1, 10], [6, 15], [10, 8]]) { ctx.fillStyle = 'rgba(210,240,255,.85)'; ctx.beginPath(); ctx.moveTo(ox - 2, -34); ctx.lineTo(ox + 2, -34); ctx.lineTo(ox, -34 + l); ctx.fill(); } },
  rune(ctx, d, T) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(209,76,255,${0.5 + 0.3 * Math.sin(T * 3 + d.x)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -24, 6, 0, TAU); ctx.moveTo(0, -32); ctx.lineTo(0, -16); ctx.moveTo(-5, -26); ctx.lineTo(5, -22); ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; ctx.lineWidth = 1; },
  lanternhang(ctx, d, T) { R2(ctx, '#3a2a1a', -0.5, -36, 1, 8); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 'rgba(255,200,110,A)', 0, -24, 16, 0.35); ctx.globalCompositeOperation = 'source-over'; OV(ctx, ['#ff7a5a', '#ffcf7a', '#7ab8ff'][d.v], 0, -24, 5, 6); },
  // floor props
  coffin(ctx, d) { SH(ctx, 16); ctx.save(); ctx.rotate(d.v ? 0.3 : -0.2); ctx.fillStyle = '#2a1a14'; ctx.beginPath(); ctx.moveTo(-7, -26); ctx.lineTo(7, -26); ctx.lineTo(10, -16); ctx.lineTo(6, 2); ctx.lineTo(-6, 2); ctx.lineTo(-10, -16); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#5a3a26'; ctx.beginPath(); ctx.moveTo(-5, -24); ctx.lineTo(5, -24); ctx.lineTo(8, -16); ctx.lineTo(4, 0); ctx.lineTo(-4, 0); ctx.lineTo(-8, -16); ctx.closePath(); ctx.fill(); R2(ctx, '#c8b070', -1, -20, 2, 12); R2(ctx, '#c8b070', -4, -16, 8, 2); ctx.restore(); },
  grave(ctx, d) { SH(ctx, 10); R2(ctx, '#4a4e58', -8, -20, 16, 20); OV(ctx, '#4a4e58', 0, -20, 8, 6); R2(ctx, '#6a6e78', -6, -20, 12, 18); OV(ctx, '#6a6e78', 0, -20, 6, 4.5); R2(ctx, '#3a3e48', -3, -16, 6, 1.5); R2(ctx, '#3a3e48', -4, -12, 8, 1.2); if (d.v === 2) R2(ctx, '#3a6a2a', -8, -2, 16, 3); },
  candles(ctx, d, T) { for (const [ox, h] of [[-5, 10], [0, 14], [5, 8], [2, 6]]) { R2(ctx, '#e8e0c8', ox - 1.5, -h, 3, h); flame(ctx, ox, -h, T, 0.5); } ctx.globalCompositeOperation = 'lighter'; glow(ctx, 'rgba(255,190,90,A)', 0, -10, 18, 0.25); ctx.globalCompositeOperation = 'source-over'; },
  honeycomb(ctx, d) { SH(ctx, 14); ctx.strokeStyle = '#8a6a10'; ctx.lineWidth = 1.4; for (const [cx, cy] of [[-6, -8], [2, -8], [-2, -15], [6, -15], [-2, -2]]) { ctx.fillStyle = d.v ? '#e8b030' : '#d8a020'; ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; ctx.lineTo(cx + Math.cos(a) * 4.4, cy + Math.sin(a) * 4.4); } ctx.closePath(); ctx.fill(); ctx.stroke(); OV(ctx, '#ffe07a', cx - 1, cy - 1, 1.4, 1); } ctx.lineWidth = 1; },
  amber(ctx, d, T) { SH(ctx, 9); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 'rgba(255,190,40,A)', 0, -8, 14, 0.25 + 0.08 * Math.sin(T * 2 + d.x)); ctx.globalCompositeOperation = 'source-over'; OV(ctx, '#c88a10', 0, -7, 8, 7); OV(ctx, '#f0b030', -1, -8, 6, 5); OV(ctx, '#3a2a0a', 1, -7, 2, 1.4); OV(ctx, '#fff0b0', -3, -11, 1.6, 1.2); },
  puddle(ctx, d, T) { OV(ctx, 'rgba(60,120,150,.45)', 0, 0, 14, 6); OV(ctx, 'rgba(180,230,250,.25)', -3, -1, 6, 2); ctx.strokeStyle = `rgba(200,240,255,${0.3 * (1 - ((T * 0.5 + d.x) % 1))})`; ctx.beginPath(); ctx.ellipse(2, 0, 10 * ((T * 0.5 + d.x) % 1), 4 * ((T * 0.5 + d.x) % 1), 0, 0, TAU); ctx.stroke(); },
  brokenpillar(ctx, d) { SH(ctx, 13); R2(ctx, '#7a7a86', -8, -20, 16, 20); R2(ctx, '#9a9aa6', -6, -20, 4, 20); ctx.fillStyle = '#7a7a86'; ctx.beginPath(); ctx.moveTo(-8, -20); ctx.lineTo(-3, -27); ctx.lineTo(2, -22); ctx.lineTo(8, -25); ctx.lineTo(8, -20); ctx.fill(); R2(ctx, '#5a5a66', -10, -2, 20, 3); OV(ctx, '#7a7a86', 14, 0, 5, 3); },
  anvil(ctx) { SH(ctx, 14); R2(ctx, '#2a2a30', -4, -10, 8, 10); R2(ctx, '#3a3a42', -12, -16, 22, 6); ctx.fillStyle = '#3a3a42'; ctx.beginPath(); ctx.moveTo(10, -16); ctx.lineTo(16, -14); ctx.lineTo(10, -11); ctx.fill(); R2(ctx, '#6a6a76', -12, -16, 22, 1.5); R2(ctx, '#1a1a20', -8, 0, 16, 2); },
  embers(ctx, d, T) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, 'rgba(255,110,30,A)', 0, -2, 16, 0.4 + 0.1 * Math.sin(T * 5 + d.x)); for (let k = 0; k < 4; k++) { const ph = (T * 0.6 + k / 4 + d.x) % 1; OV(ctx, `rgba(255,170,60,${1 - ph})`, Math.sin(k * 2 + T) * 5, -2 - ph * 22, 1.2, 1.2); } ctx.globalCompositeOperation = 'source-over'; OV(ctx, '#3a1a10', 0, 0, 9, 3.5); OV(ctx, '#ff6a1a', -2, -1, 3, 1.2); OV(ctx, '#ff9a3a', 3, 0, 2, 1); },
  reeds(ctx, d, T) { ctx.strokeStyle = '#5a7a2a'; ctx.lineWidth = 2; for (let k = -2; k <= 2; k++) { const sw = Math.sin(T * 1.4 + d.x + k) * 2; ctx.beginPath(); ctx.moveTo(k * 3, 0); ctx.quadraticCurveTo(k * 3 + sw, -10, k * 4 + sw * 1.5, -20 - Math.abs(k) * -2); ctx.stroke(); if (k % 2) OV(ctx, '#6a4a2a', k * 4 + sw * 1.5, -20, 1.6, 4); } ctx.lineWidth = 1; },
  lilypad(ctx, d) { OV(ctx, 'rgba(40,80,60,.5)', 0, 0, 12, 5); OV(ctx, '#3a8a3a', -2, -1, 6, 3); OV(ctx, '#4aa84a', 5, 1, 4, 2); if (d.v) OV(ctx, '#ffb0d0', -2, -2, 2, 1.4); },
  cage(ctx) { SH(ctx, 14); R2(ctx, '#3a3a42', -11, -2, 22, 3); R2(ctx, '#3a3a42', -11, -30, 22, 3); for (let a = -10; a <= 10; a += 4) R2(ctx, '#6a6a76', a, -28, 1.6, 26); OV(ctx, '#e8e2d0', 2, -5, 3, 2.5); },
  straw(ctx, d) { OV(ctx, '#8a7a3a', 0, 0, 13, 5); ctx.strokeStyle = '#c8b060'; for (let k = 0; k < 9; k++) { ctx.beginPath(); ctx.moveTo(-11 + k * 2.6, 1); ctx.lineTo(-13 + k * 3 + (k % 3), -4 - (k % 2) * 2); ctx.stroke(); } },
  glowshroom(ctx, d, T) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, 'rgba(120,230,255,A)', 0, -8, 16, 0.3 + 0.1 * Math.sin(T * 2 + d.x)); ctx.globalCompositeOperation = 'source-over'; for (const [ox, h, r] of [[-4, 10, 5], [4, 7, 4], [0, 4, 2.5]]) { R2(ctx, '#d8e8f0', ox - 1, -h, 2, h); OV(ctx, '#5ad8ff', ox, -h, r, r * 0.6); OV(ctx, '#c8f8ff', ox - 1, -h - 1, r * 0.4, r * 0.25); } },
  statue(ctx, d) { SH(ctx, 13); R2(ctx, '#5a5a66', -10, -8, 20, 8); R2(ctx, '#7a7a86', -8, -10, 16, 3); R2(ctx, '#9a9aa6', -5, -36, 10, 26); OV(ctx, '#9a9aa6', 0, -40, 5, 5); R2(ctx, '#7a7a86', 5, -34, 3, 16); R2(ctx, '#b8b8c4', 7, -48, 1.5, 30); R2(ctx, '#b8b8c4', -3, -36, 2, 26); },
  rug(ctx, d) { const c = d.v === 1 ? ['#3a3ab8', '#d8c050'] : d.v === 2 ? ['#2a6a4a', '#e8d8a0'] : ['#8a1a2a', '#d8b050']; ctx.fillStyle = c[0]; ctx.fillRect(-20, -10, 40, 20); ctx.strokeStyle = c[1]; ctx.lineWidth = 2; ctx.strokeRect(-17, -7, 34, 14); ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(0, -4); ctx.lineTo(6, 0); ctx.lineTo(0, 4); ctx.closePath(); ctx.stroke(); ctx.lineWidth = 1; },
  candelabra(ctx, d, T) { SH(ctx, 8); R2(ctx, '#8a7a3a', -1, -24, 2, 24); R2(ctx, '#8a7a3a', -6, -2, 12, 2); R2(ctx, '#8a7a3a', -8, -24, 16, 2); for (const ox of [-8, 0, 8]) { R2(ctx, '#e8e0c8', ox - 1, -30, 2, 6); flame(ctx, ox, -30, T, 0.5); } ctx.globalCompositeOperation = 'lighter'; glow(ctx, 'rgba(255,190,90,A)', 0, -30, 22, 0.25); ctx.globalCompositeOperation = 'source-over'; },
  armorstand(ctx) { SH(ctx, 10); R2(ctx, '#4a3a2a', -1, -30, 2, 30); R2(ctx, '#4a3a2a', -6, -1, 12, 2); R2(ctx, '#8a8a96', -8, -26, 16, 14); R2(ctx, '#a8a8b4', -6, -26, 4, 14); OV(ctx, '#8a8a96', 0, -32, 5, 5); R2(ctx, '#1a1a20', -3, -33, 6, 1.5); },
  snowdrift(ctx, d) { OV(ctx, 'rgba(150,190,220,.4)', 0, 1, 15, 5); OV(ctx, '#e8f4ff', -3, -2, 10, 5); OV(ctx, '#ffffff', 4, -1, 7, 4); OV(ctx, '#d0e4f4', -6, 0, 5, 2); },
  icecrystal(ctx, d, T) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, 'rgba(160,230,255,A)', 0, -10, 16, 0.25); ctx.globalCompositeOperation = 'source-over'; for (const [ox, h, w] of [[-5, 14, 4], [2, 20, 5], [7, 10, 3]]) { ctx.fillStyle = '#a0e0ff'; ctx.beginPath(); ctx.moveTo(ox - w, 0); ctx.lineTo(ox, -h); ctx.lineTo(ox + w, 0); ctx.fill(); ctx.fillStyle = '#e8faff'; ctx.beginPath(); ctx.moveTo(ox - w * 0.3, -2); ctx.lineTo(ox, -h + 2); ctx.lineTo(ox + w * 0.2, -2); ctx.fill(); } },
  runecircle(ctx, d, T) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(209,76,255,${0.35 + 0.15 * Math.sin(T * 2 + d.x)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, 20, 9, 0, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, 0, 13, 6, 0, 0, TAU); ctx.stroke(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + T * 0.3; R2(ctx, 'rgba(230,140,255,.7)', Math.cos(a) * 16.5 - 1, Math.sin(a) * 7.5 - 1, 2, 2); } ctx.globalCompositeOperation = 'source-over'; ctx.lineWidth = 1; },
  voidcrystal(ctx, d, T) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, 'rgba(209,76,255,A)', 0, -12, 18, 0.3 + 0.1 * Math.sin(T * 3 + d.x)); ctx.globalCompositeOperation = 'source-over'; const y = Math.sin(T * 2 + d.x) * 2; ctx.fillStyle = '#5a1a8a'; ctx.beginPath(); ctx.moveTo(0, -26 + y); ctx.lineTo(6, -14 + y); ctx.lineTo(0, -4 + y); ctx.lineTo(-6, -14 + y); ctx.fill(); ctx.fillStyle = '#d14cff'; ctx.beginPath(); ctx.moveTo(0, -24 + y); ctx.lineTo(3, -14 + y); ctx.lineTo(0, -8 + y); ctx.fill(); OV(ctx, 'rgba(0,0,0,.3)', 0, 2, 7, 2.5); },
  tentacle(ctx, d, T) { OV(ctx, '#1a0a2a', 0, 1, 8, 3); ctx.strokeStyle = '#3a1a5a'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); for (let k = 1; k <= 6; k++) ctx.lineTo(Math.sin(T * 2 + k * 0.8 + d.x) * k * 1.4, -k * 5); ctx.stroke(); ctx.strokeStyle = '#7a3ab8'; ctx.lineWidth = 2; ctx.stroke(); ctx.lineCap = 'butt'; ctx.lineWidth = 1; },
};

/**
 * Dress a standard dungeon: fixtures on the walls bordering each room, and props on its floor away from the middle
 * (fights happen there) and away from the doors. Floor-level things (rugs, puddles, rune circles) go first so they sit under the rest.
 */
export function dressDungeon(a, id, rand, ri, pick) {
  const S = DRESS[id]; if (!S) return; const W = a.W, T = a.tiles, floorAt = (x, y) => T[Math.floor(y) * W + Math.floor(x)] === 0, wallAt = (x, y) => T[Math.floor(y) * W + Math.floor(x)] !== 0;
  const flat = new Set(['rug', 'puddle', 'runecircle', 'lilypad', 'straw', 'snowdrift']), under = [], over = [];
  const near = (x, y, r) => [...under, ...over, ...a.decor].some((q) => Math.hypot(q.x - x, q.y - y) < r);
  for (const r of [...a.rooms, ...(a.branches || [])]) {
    const doorNear = (x, y) => (r.doors || []).some(([dx, dy]) => Math.hypot(dx + 0.5 - x, dy + 0.5 - y) < 2.6);
    // wall fixtures: along the room's top wall (the walls you see the face of), spaced out
    if (S.fix.length) for (let x = r.x + 1; x < r.x + r.w - 1; x++) for (let y = r.y; y < r.y + r.h; y++) {
      if (!floorAt(x + 0.5, y + 0.5) || !wallAt(x + 0.5, y - 0.5)) continue; if (Math.random() > 0.22 || doorNear(x + 0.5, y + 0.5) || near(x + 0.5, y + 0.1, 2.6)) break;
      over.push({ k: pick(S.fix), x: x + 0.5, y: y + 0.12, v: ri(0, 2) }); break;
    }
    // floor props: a few per room, kept off the centre and the doors
    if (S.props.length) for (let k = 0, n = Math.round((r.w * r.h) / 30) + ri(1, 3); k < n; k++) for (let t = 0; t < 25; t++) {
      const x = r.x + rand(1, r.w - 1), y = r.y + rand(1, r.h - 1); if (!floorAt(x, y) || Math.hypot(x - r.cx, y - r.cy) < Math.min(r.w, r.h) * 0.3 || doorNear(x, y) || near(x, y, 1.8)) continue;
      const kind = pick(S.props); (flat.has(kind) ? under : over).push({ k: kind, x, y, v: ri(0, 2) }); break;
    }
  }
  a.decor.unshift(...under); a.decor.push(...over);
}
