// Enchantment icons: every enchantment gets its own 24x24 icon, built from its parts so no two look alike:
// a frame for its family (flat, relative, conversion, dual, tradeoff, reward, weapon, ability, regen, armor, proc, unique),
// the glyph and colour of each stat it touches, arrows for conversions and tradeoffs, and a trigger ring for procs.
import { ENCHANTS } from './enchants.js';

const COL = { atk: '#ff6a5a', def: '#b8c4d8', dex: '#7bdc6a', mp: '#5a8aff', hp: '#ff4a7a', spd: '#ffe27a', vit: '#ff9a4a', wis: '#b88aff' };
const cache = new Map();
const P = (x, pts, fill, stroke) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.stroke(); } };
const C = (x, cx, cy, r, fill) => { x.fillStyle = fill; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); };
/** A stat's glyph, centred on (cx, cy) at scale s (1 = about 10px). */
function glyph(x, k, cx, cy, s = 1) {
  const c = COL[k] || '#fff'; x.save(); x.translate(cx, cy); x.scale(s, s); x.lineWidth = 1.6; x.lineCap = 'round';
  if (k === 'atk') { P(x, [[-1, 4], [1, 4], [1, -4], [0, -5.5], [-1, -4]], c); x.fillStyle = c; x.fillRect(-3, 2.4, 6, 1.4); x.fillRect(-0.6, 3.8, 1.2, 2); } // a sword
  else if (k === 'def') P(x, [[-4, -4], [4, -4], [4, 0], [0, 5], [-4, 0]], c, '#0a0614'); // a shield
  else if (k === 'dex') { x.strokeStyle = c; x.beginPath(); x.moveTo(-4, 4); x.lineTo(4, -4); x.stroke(); P(x, [[4, -4], [0.6, -3.6], [3.6, -0.6]], c); x.beginPath(); x.moveTo(-4, 4); x.lineTo(-4.6, 1.8); x.moveTo(-4, 4); x.lineTo(-1.8, 4.6); x.stroke(); } // an arrow
  else if (k === 'mp') { C(x, 0, 1.4, 3.4, c); P(x, [[-3, 0.6], [3, 0.6], [0, -5]], c); C(x, -1.2, 0.6, 0.9, 'rgba(255,255,255,.7)'); } // a drop
  else if (k === 'hp') { C(x, -2, -1, 2.6, c); C(x, 2, -1, 2.6, c); P(x, [[-4.4, 0], [4.4, 0], [0, 4.8]], c); } // a heart
  else if (k === 'spd') { P(x, [[-4, 2], [3, -4], [1, 0], [4, 0], [-3, 5], [-1, 1.4]], c); } // a lightning wing
  else if (k === 'vit') { x.fillStyle = c; x.fillRect(-1.4, -4.4, 2.8, 8.8); x.fillRect(-4.4, -1.4, 8.8, 2.8); } // a cross
  else if (k === 'wis') { x.fillStyle = c; x.beginPath(); x.ellipse(0, 0, 4.6, 2.8, 0, 0, Math.PI * 2); x.fill(); C(x, 0, 0, 1.6, '#1a1028'); C(x, 0.5, -0.5, 0.5, '#fff'); } // an eye
  x.restore();
}
const arrow = (x, x0, y0, x1, y1, col = '#fff') => { x.strokeStyle = col; x.lineWidth = 1.4; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); const a = Math.atan2(y1 - y0, x1 - x0); P(x, [[x1, y1], [x1 - Math.cos(a - 0.5) * 3, y1 - Math.sin(a - 0.5) * 3], [x1 - Math.cos(a + 0.5) * 3, y1 - Math.sin(a + 0.5) * 3]], col); };
const updown = (x, cx, cy, up, col) => P(x, up ? [[cx, cy - 2.4], [cx + 2.2, cy + 1.2], [cx - 2.2, cy + 1.2]] : [[cx, cy + 2.4], [cx + 2.2, cy - 1.2], [cx - 2.2, cy - 1.2]], col);
const frame = (x, fill, edge, shape = 'square') => { x.lineWidth = 1.5; if (shape === 'circle') { C(x, 12, 12, 11, edge); C(x, 12, 12, 9.6, fill); } else if (shape === 'diamond') P(x, [[12, 1], [23, 12], [12, 23], [1, 12]], fill, edge); else if (shape === 'hex') P(x, [[6, 1.5], [18, 1.5], [23, 12], [18, 22.5], [6, 22.5], [1, 12]], fill, edge); else { x.fillStyle = edge; x.fillRect(1, 1, 22, 22); x.fillStyle = fill; x.fillRect(2.5, 2.5, 19, 19); } };
const TRIG = { shoot: '#ff9a3a', ability: '#5ab8ff', hit: '#ff4a5a' };
const STATUS = { berserk: ['#ff6a5a', 'B'], armored: ['#b8c4d8', 'A'], damaging: ['#ff9a3a', 'D'], energized: ['#5a8aff', 'E'], healing: ['#7bdc7b', 'H'] };
const letter = (x, t, cx, cy, col, sz = 9) => { x.fillStyle = col; x.font = `700 ${sz}px monospace`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, cx, cy + 0.5); };
// bespoke glyphs for the named unique enchantments
const UGLYPH = {
  shaitan: (x) => { glyph(x, 'atk', 12, 12, 1.2); C(x, 12, 5, 1.6, '#ff3a2a'); }, sandstone: (x) => { glyph(x, 'def', 12, 12, 1.2); x.fillStyle = '#d8b880'; for (let k = 0; k < 4; k++) x.fillRect(8 + k * 2.4, 16, 1.4, 1.4); },
  pirate: (x) => { glyph(x, 'dex', 12, 12, 1.1); P(x, [[6, 6], [9, 4], [12, 6]], '#2a2a3a'); }, mermaid: (x) => { glyph(x, 'mp', 12, 11, 1.1); P(x, [[9, 18], [12, 15], [15, 18], [12, 17]], '#5ad8c8'); },
  vampiric: (x) => { glyph(x, 'hp', 12, 12, 1.1); P(x, [[10, 15], [11, 18], [12, 15]], '#fff'); P(x, [[13, 15], [14, 18], [15, 15]], '#fff'); }, stheno: (x) => { glyph(x, 'spd', 12, 12, 1.2); C(x, 17, 6, 1.3, '#7bdc6a'); },
  crystalline: (x) => { P(x, [[12, 3], [17, 9], [12, 21], [7, 9]], '#8ad8ff', '#fff'); glyph(x, 'vit', 12, 11, 0.6); }, avalon: (x) => { glyph(x, 'wis', 12, 12, 1.2); P(x, [[8, 5], [12, 2], [16, 5]], '#ffd34d'); },
  jester: (x) => { P(x, [[5, 16], [8, 5], [12, 12], [16, 5], [19, 16]], '#a05ae0'); C(x, 8, 5, 1.5, '#ffd34d'); C(x, 16, 5, 1.5, '#ffd34d'); C(x, 12, 12, 1.2, '#ff5a7a'); },
  flurry: (x) => { for (let k = 0; k < 3; k++) arrow(x, 5, 7 + k * 5, 19, 7 + k * 5, '#ffe27a'); }, overwhelm: (x) => { glyph(x, 'atk', 12, 12, 1.5); updown(x, 19, 6, true, '#ff6a5a'); },
  unholy: (x) => { P(x, [[7, 19], [7, 9], [12, 4], [17, 9], [17, 19], [15, 16], [12, 19], [9, 16]], '#7a4aa8'); C(x, 10, 10, 1.2, '#ff6aff'); C(x, 14, 10, 1.2, '#ff6aff'); },
  lucky: (x) => { for (const [a, c] of [[0, '#7bdc6a'], [1.57, '#7bdc6a'], [3.14, '#7bdc6a'], [4.71, '#5ab83a']]) C(x, 12 + Math.cos(a) * 3.4, 12 + Math.sin(a) * 3.4, 3, c); C(x, 12, 12, 1.4, '#ffd34d'); },
  geb: (x) => { P(x, [[5, 19], [12, 5], [19, 19]], '#c8a060'); glyph(x, 'atk', 12, 14, 0.6); }, nut: (x) => { C(x, 12, 12, 7, '#2a3a8a'); for (const [a, b] of [[8, 9], [15, 8], [11, 15], [16, 15]]) C(x, a, b, 0.8, '#fff'); glyph(x, 'wis', 12, 12, 0.6); },
  bes: (x) => { glyph(x, 'def', 12, 12, 1.1); C(x, 12, 11, 2.2, '#ffd34d'); }, battery: (x) => { x.fillStyle = '#5a8aff'; x.fillRect(7, 6, 10, 14); x.fillRect(10, 4, 4, 2); x.fillStyle = '#c8e0ff'; x.fillRect(9, 9, 6, 2); x.fillRect(9, 13, 6, 2); x.fillRect(9, 17, 6, 1.5); },
  overload: (x) => { glyph(x, 'atk', 10, 12, 1.1); updown(x, 18, 7, true, '#ffd34d'); glyph(x, 'hp', 18, 17, 0.45); }, overdrive: (x) => { arrow(x, 4, 12, 15, 12, '#ffe27a'); arrow(x, 4, 8, 13, 8, '#ffe27a'); glyph(x, 'def', 18, 17, 0.45); },
  candy: (x) => { P(x, [[6, 12], [12, 6], [18, 12], [12, 18]], '#ff8ac8'); x.strokeStyle = '#fff'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(8, 10); x.lineTo(14, 16); x.moveTo(10, 8); x.lineTo(16, 14); x.stroke(); },
  freezing: (x) => { glyph(x, 'hp', 12, 12, 1); x.strokeStyle = '#bfe8ff'; x.lineWidth = 1.2; for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3; x.beginPath(); x.moveTo(12 - Math.cos(a) * 9, 12 - Math.sin(a) * 9); x.lineTo(12 + Math.cos(a) * 9, 12 + Math.sin(a) * 9); x.stroke(); } },
  frostbarrier: (x) => { glyph(x, 'def', 12, 12, 1.2); x.strokeStyle = '#bfe8ff'; x.lineWidth = 1; x.beginPath(); x.moveTo(12, 7); x.lineTo(12, 16); x.moveTo(8, 11); x.lineTo(16, 11); x.stroke(); },
  permafrost: (x) => { glyph(x, 'mp', 12, 12, 1.1); x.strokeStyle = '#ffffff'; x.lineWidth = 1; x.beginPath(); x.moveTo(9, 13); x.lineTo(15, 13); x.moveTo(12, 10); x.lineTo(12, 16); x.stroke(); },
  golems: (x) => { C(x, 12, 17, 4.4, '#f4faff'); C(x, 12, 10, 3.4, '#f4faff'); C(x, 12, 5, 2.4, '#f4faff'); C(x, 11, 5, 0.6, '#1a2030'); C(x, 13, 5, 0.6, '#1a2030'); },
  eternal: (x) => { x.strokeStyle = '#7bdc7b'; x.lineWidth = 2; x.beginPath(); x.arc(9, 12, 4, 0, Math.PI * 2); x.stroke(); x.strokeStyle = '#5a8aff'; x.beginPath(); x.arc(15, 12, 4, 0, Math.PI * 2); x.stroke(); },
  razor: (x) => { for (const [a, b, c] of [[6, 18, 0.5], [12, 6, 0], [17, 14, -0.4]]) { x.save(); x.translate(a, b); x.rotate(c); P(x, [[0, -5], [2, 0], [0, 5], [-2, 0]], '#bfe8ff', '#fff'); x.restore(); } },
};
/** The icon for an enchantment id, as a data URL (cached). */
export function enchantIcon(id) {
  if (cache.has(id)) return cache.get(id); const E = ENCHANTS[id]; if (!E) return '';
  const c = document.createElement('canvas'); c.width = c.height = 24; const x = c.getContext('2d'), fx = E.lv(1), parts = id.split('_');
  if (E.unique) { frame(x, '#2a2010', '#ffd34d', 'hex'); (UGLYPH[id] || ((q) => glyph(q, 'atk', 12, 12)))(x); }
  else if (E.cat === 'flat') { const k = parts[1]; frame(x, '#16101e', COL[k], 'circle'); glyph(x, k, 12, 12, 1.25); letter(x, '+', 19, 5, '#fff', 8); }
  else if (E.cat === 'rel') { const k = parts[1]; frame(x, '#16101e', COL[k], 'circle'); glyph(x, k, 10, 13, 1); letter(x, '%', 18, 6, '#fff', 8); }
  else if (E.cat === 'conv') { const [, f, t] = parts; frame(x, '#16101e', COL[t], 'square'); glyph(x, f, 7, 7, 0.75); arrow(x, 9, 10, 14, 14, '#fff'); glyph(x, t, 17, 17, 0.8); }
  else if (E.cat === 'dual') { const [, a, b] = parts; frame(x, '#16101e', '#8a7aa8'); P(x, [[2.5, 2.5], [21.5, 2.5], [2.5, 21.5]], COL[a] + '33'); P(x, [[21.5, 2.5], [21.5, 21.5], [2.5, 21.5]], COL[b] + '33'); glyph(x, a, 8, 8, 0.75); glyph(x, b, 16, 16, 0.75); }
  else if (E.cat === 'trade') { const [, a, b] = parts; frame(x, '#16101e', '#c8a050'); glyph(x, a, 8, 9, 0.8); updown(x, 8, 19, true, '#7bdc7b'); glyph(x, b, 16, 9, 0.6); updown(x, 16, 19, false, '#ff5a5a'); }
  else if (E.cat === 'reward') { frame(x, '#1c1608', '#ffd34d', 'diamond'); if (id === 'loot') { P(x, [[8, 10], [16, 10], [17, 18], [7, 18]], '#a06a3a'); x.fillStyle = '#ffd34d'; x.fillRect(10, 8, 4, 2); } else if (id === 'xp') letter(x, 'XP', 12, 12, '#8fd14f', 8); else { for (const [a, b, r] of [[9, 9, 1.6], [15, 11, 1.2], [11, 15, 1.4], [15, 16, 0.9]]) P(x, [[a, b - r * 2], [a + r * 0.6, b], [a, b + r * 2], [a - r * 0.6, b]], '#e8c8ff'); } }
  else if (E.cat === 'weapon') { frame(x, '#1e1010', '#ff8a5a'); const W = { wdmg: () => { glyph(x, 'atk', 10, 12, 1.1); updown(x, 18, 8, true, '#7bdc7b'); }, wrate: () => { for (let k = 0; k < 3; k++) arrow(x, 5, 7 + k * 5, 17, 7 + k * 5, '#ffe27a'); },
      wdmgtrade: () => { glyph(x, 'atk', 8, 10, 0.9); updown(x, 8, 19, true, '#7bdc7b'); arrow(x, 13, 9, 20, 9, '#ffe27a'); updown(x, 17, 17, false, '#ff5a5a'); }, wratetrade: () => { arrow(x, 4, 9, 11, 9, '#ffe27a'); updown(x, 8, 18, true, '#7bdc7b'); glyph(x, 'atk', 17, 10, 0.7); updown(x, 17, 19, false, '#ff5a5a'); },
      wlife: () => { P(x, [[7, 5], [17, 5], [12, 12]], '#e8d8b0'); P(x, [[7, 19], [17, 19], [12, 12]], '#c8a870'); }, wspd: () => { C(x, 17, 12, 3, '#ffe27a'); for (let k = 0; k < 3; k++) { x.fillStyle = '#ffe27a88'; x.fillRect(4 + k * 2, 9 + k * 2, 8 - k * 2, 1.2); } } }; (W[id] || W.wdmg)(); }
  else if (E.cat === 'ability') { frame(x, '#0e1626', '#5ab8ff'); if (id === 'mpcost') { glyph(x, 'mp', 10, 12, 1.1); letter(x, '−', 18, 7, '#fff', 10); } else if (id === 'statmod') { P(x, [[12, 4], [19, 12], [12, 20], [5, 12]], 'none', '#c8a8ff'); x.strokeStyle = '#c8a8ff'; x.stroke(); updown(x, 12, 12, true, '#ffd34d'); } else { C(x, 9, 13, 3.4, '#a8e0c8'); C(x, 9, 8, 2.4, '#a8e0c8'); updown(x, 17, 8, true, '#7bdc7b'); updown(x, 17, 17, false, '#ff5a5a'); } }
  else if (E.cat === 'regen') { const k = id.startsWith('m') ? 'mp' : 'hp'; frame(x, '#0e1a12', COL[k], 'circle'); glyph(x, k, 12, 12, 0.9); x.strokeStyle = '#fff'; x.lineWidth = 1.2; x.beginPath(); x.arc(12, 12, 7, -0.4, 4.4); x.stroke(); if (id.endsWith('p')) letter(x, '%', 18, 18, '#fff', 7); }
  else if (E.cat === 'armor') { frame(x, '#161a22', '#b8c4d8'); glyph(x, 'def', 12, 11, 1.1); x.strokeStyle = '#fff'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(8, 18); x.lineTo(12, 20); x.lineTo(16, 18); x.stroke(); }
  else if (E.cat === 'proc') { const q = fx.procs[0], tc = TRIG[q.trig]; frame(x, '#14101c', tc, 'circle'); x.strokeStyle = tc; x.lineWidth = 1; x.setLineDash([2, 2]); x.beginPath(); x.arc(12, 12, 7.4, 0, Math.PI * 2); x.stroke(); x.setLineDash([]);
    if (q.trig === 'shoot') P(x, [[19, 3], [21, 5], [17, 6]], tc); else if (q.trig === 'ability') P(x, [[19, 2], [21.5, 5], [19, 8], [16.5, 5]], tc); else P(x, [[17, 2], [21, 4], [19, 5], [22, 8], [17, 6]], tc);
    if (q.kind === 'stat') glyph(x, q.stat, 12, 12, 0.85); else if (q.kind === 'heal') glyph(x, 'hp', 12, 12, 0.85); else if (q.kind === 'magic') glyph(x, 'mp', 12, 12, 0.85); else if (q.kind === 'status') { const [sc, t] = STATUS[q.st]; letter(x, t, 12, 12, sc, 10); } else if (q.kind === 'retal') { arrow(x, 7, 17, 17, 7, '#ff8a4a'); } }
  const url = c.toDataURL(); cache.set(id, url); return url;
}
