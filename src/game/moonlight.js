// The Moonlight Village and everything that leads to it.
//  Realm:   the Colossal Mantis (drops the portal sometimes), the Alluring Blossom set piece (always drops it) and the
//           Ethereal Shrine realm boss (wakes after wisps are gathered; collapses into the portal).
//  Dungeon: a hand-made village (spawn clearing, tutorial street, hidden Challenge Gate and Tutorial Skip, the dance
//           arena, fishing dock, shrine, rice field and the hidden Resting Grounds). Village Girl Umi guides you; three
//           dancers perform the Moonlight Dance (Damage and Danmaku phases with a progress meter and Lanterns); a secret
//           Kitsune Umi fight follows if you answer her question. Spirits collected during the dance set the loot tier.
//  Also:    friendly spirits summoned by the village uniques, the fishing minigame, the extra bullet movement used by the
//           dance patterns, and the new bullet looks.
import { ENEMIES, DUNGEONS, item, STATS, UNIQUES } from './data.js';
import { enemySprite, npcSprite, glowSprite, floorSprite, plankSprite, waterSprite } from './sprites.js';
import { DANCERS, SUPPORT, SHRINE, BLOSSOM, sh, ring, fan, every, aimAt, conv } from './danmaku.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const TAU = Math.PI * 2;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ====================================================================== the village map */
/** Fixed layout (tiles). Floor types (a.ft) on walkable tiles: 1 street stone, 2 dirt, 3 planks, 4 night grass, 5 shrine
 * wood, 6 arena stone, 7 hidden path (looks like the surrounding dark), 8 rice-field dyke. On walls: 9 deep water. */
export const VIL = {
  W: 150, H: 100, spawn: { x: 37, y: 69.5 },
  arena: { x0: 66, y0: 33, x1: 90, y1: 57, cx: 78.5, cy: 45.5, H: 11.5 },
  gate: { x0: 64, x1: 65, y0: 41, y1: 49 }, tut: [33, 44, 55], streetEnd: { x: 60.5, y: 45.5 },
  octa: { x: 28.5, y: 24.5 }, dock: { x: 78.5, y: 15 }, pond: { x0: 58, x1: 98, y0: 2, y1: 11 },
  shrine: { x: 118.5, y: 45.5 }, rice: { x0: 62, x1: 94, y0: 64, y1: 92, umi: { x: 78.5, y: 70.5 } },
  chal: { x: 10.5, y: 57.5, gate: { x: 10.5, y: 54.5 } }, skip: { x: 50.5, y: 90.5, r: 7.5 },
  rest: { x: 133.5, y: 13.5 },
};
export function makeVillage(id) {
  const D = DUNGEONS[id], { W, H } = VIL, tiles = new Uint8Array(W * H).fill(1), ft = new Uint8Array(W * H);
  const set = (x, y, t, f) => { if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return; tiles[y * W + x] = t; ft[y * W + x] = f; };
  const rect = (x0, y0, x1, y1, t, f) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, t, f); };
  const circ = (cx, cy, r, t, f) => { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) set(x, y, t, f); };
  rect(26, 64, 48, 74, 0, 4); circ(37.5, 69.5, 3.6, 0, 1); // spawn clearing
  rect(31, 49, 35, 64, 0, 2); // lane up to the street
  rect(24, 41, 63, 49, 0, 1); // the tutorial street
  rect(26, 28, 30, 41, 0, 2); circ(28.5, 24.5, 5.6, 0, 1); // north lane and the gate plaza
  const A = VIL.arena; rect(A.x0, A.y0, A.x1, A.y1, 0, 6); for (let x = A.x0; x <= A.x1; x++) { ft[A.y0 * W + x] = 1; ft[A.y1 * W + x] = 1; } for (let y = A.y0; y <= A.y1; y++) { ft[y * W + A.x0] = 1; ft[y * W + A.x1] = 1; }
  rect(74, 19, 82, 32, 0, 1); rect(70, 12, 86, 18, 0, 3); rect(VIL.pond.x0, VIL.pond.y0, VIL.pond.x1, VIL.pond.y1, 2, 0); // north arm, dock, pond
  rect(75, 58, 81, 63, 0, 1); // south arm
  for (let y = 64; y <= 92; y++) for (let x = 62; x <= 94; x++) { if ((x - 62) % 6 === 0 || (y - 64) % 7 === 0) set(x, y, 0, 8); else set(x, y, 2, 0); } // rice paddies and dykes
  rect(96, 1, 104, H - 2, 1, 9); // the river (deep)
  rect(91, 43, 108, 47, 0, 3); // bridge
  rect(109, 36, 126, 55, 0, 5); // shrine grounds
  rect(10, 69, 25, 70, 0, 7); rect(10, 62, 11, 68, 0, 7); rect(4, 51, 17, 61, 0, 4); circ(10.5, 57.5, 3.4, 0, 1); // hidden way to the Challenge Gate
  rect(45, 75, 46, 83, 0, 7); circ(VIL.skip.x, VIL.skip.y, VIL.skip.r, 0, 6); // hidden way to the Tutorial Skip
  circ(VIL.rest.x, VIL.rest.y, 7, 0, 4); // the Resting Grounds (sealed until Kitsune Umi falls)
  const gateCells = []; for (let y = VIL.gate.y0; y <= VIL.gate.y1; y++) for (let x = VIL.gate.x0; x <= VIL.gate.x1; x++) { gateCells.push([x, y]); tiles[y * W + x] = 1; ft[y * W + x] = 0; }
  const secret = []; for (let x = 95; x <= 138; x++) for (const y of [87, 88]) if (tiles[y * W + x] !== 0) secret.push([x, y]); for (let y = 19; y <= 86; y++) for (const x of [137, 138]) if (tiles[y * W + x] !== 0) secret.push([x, y]);
  const rooms = [{ x: 26, y: 64, w: 22, h: 10, cx: 37.5, cy: 69.5, kind: 'spawn', doors: [] }, { x: A.x0, y: A.y0, w: A.x1 - A.x0, h: A.y1 - A.y0, cx: A.cx, cy: A.cy, kind: 'arena', doors: [] }];
  return { type: 'dungeon', id, name: D.name, W, H, tiles, ft, village: true, rooms, branches: [], gateCells, secret, spawn: { ...VIL.spawn }, theme: { floor: D.floor, wall: D.wall } };
}

/* ====================================================================== small canvas helpers */
const TILE = 48, TC = new Map();
function tileCanvas(key, draw) { let c = TC.get(key); if (c) return c; c = document.createElement('canvas'); c.width = TILE; c.height = TILE; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; draw(x); TC.set(key, c); return c; }
const srnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
/** A speckled ground tile (3px art pixels). */
function speckle(key, base, dots, v) {
  return tileCanvas(`${key}:${v}`, (x) => { x.fillStyle = base; x.fillRect(0, 0, TILE, TILE); const r = srnd(v * 977 + key.length * 31); for (const [c, n] of dots) { x.fillStyle = c; for (let i = 0; i < n; i++) x.fillRect(Math.floor(r() * 16) * 3, Math.floor(r() * 16) * 3, 3, 3); } });
}
const voidTile = (v) => tileCanvas(`void:${v}`, (x) => { x.fillStyle = '#060810'; x.fillRect(0, 0, TILE, TILE); const r = srnd(v * 131 + 7); x.fillStyle = '#0c1220'; for (let i = 0; i < 10; i++) x.fillRect(Math.floor(r() * 16) * 3, Math.floor(r() * 16) * 3, 3, 3); if (v === 1) { x.fillStyle = '#5a6a8a'; x.fillRect(21, 15, 3, 3); } if (v === 3) { x.fillStyle = '#3a4a6a'; x.fillRect(33, 33, 3, 3); } });
const SPR = new Map();
function sprite(key, w, h, draw) { let c = SPR.get(key); if (c) return c; c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h); SPR.set(key, c); return c; }

/* ====================================================================== bullet looks */
function shotSprite(look, col, sz) {
  const R = Math.round(11 * sz), S = R * 2 + 6;
  return sprite(`s:${look}:${col}:${sz}`, S, S, (x) => {
    const c = S / 2; x.translate(c, c); x.lineJoin = 'round';
    const dark = '#0a0614', body = (fn) => { x.fillStyle = dark; x.save(); x.scale(1.22, 1.22); fn(); x.fill(); x.restore(); x.fillStyle = col; fn(); x.fill(); };
    if (look === 'star' || look === 'shuriken') { const n = look === 'star' ? 5 : 4, ri = look === 'star' ? R * 0.42 : R * 0.3; body(() => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU - Math.PI / 2, r = i % 2 ? ri : R; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); }); x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, R * 0.22, 0, TAU); x.fill(); }
    else if (look === 'bubble') { x.fillStyle = dark; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill(); x.fillStyle = col; x.globalAlpha = 0.75; x.beginPath(); x.arc(0, 0, R - 2, 0, TAU); x.fill(); x.globalAlpha = 1; x.fillStyle = '#ffffff'; x.beginPath(); x.arc(-R * 0.35, -R * 0.35, R * 0.28, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, R - 3, 0.3, 1.4); x.stroke(); }
    else if (look === 'twirl') { x.strokeStyle = dark; x.lineWidth = 6; x.beginPath(); for (let t = 0; t < 9; t += 0.2) x.lineTo(Math.cos(t) * t * R / 9, Math.sin(t) * t * R / 9); x.stroke(); x.strokeStyle = col; x.lineWidth = 3; x.stroke(); x.fillStyle = '#fff'; x.fillRect(-2, -2, 4, 4); }
    else if (look === 'wave' || look === 'note') { x.strokeStyle = dark; x.lineWidth = R * 0.7; x.beginPath(); x.arc(-R * 0.4, 0, R * 0.9, -1.1, 1.1); x.stroke(); x.strokeStyle = col; x.lineWidth = R * 0.42; x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.arc(-R * 0.4, 0, R * 0.9, -0.5, 0.2); x.stroke(); }
    else if (look === 'petal' || look === 'leaf') { body(() => { x.beginPath(); x.moveTo(-R, 0); x.quadraticCurveTo(0, -R * (look === 'leaf' ? 0.65 : 0.8), R, 0); x.quadraticCurveTo(0, R * (look === 'leaf' ? 0.65 : 0.8), -R, 0); }); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-R * 0.7, 0); x.lineTo(R * 0.6, 0); x.stroke(); }
    else if (look === 'flower') { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; x.fillStyle = dark; x.beginPath(); x.arc(Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5, R * 0.55, 0, TAU); x.fill(); } for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; x.fillStyle = col; x.beginPath(); x.arc(Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5, R * 0.42, 0, TAU); x.fill(); } x.fillStyle = '#fff0a0'; x.beginPath(); x.arc(0, 0, R * 0.32, 0, TAU); x.fill(); }
    else if (look === 'bolt') { body(() => { x.beginPath(); x.moveTo(R, 0); x.lineTo(-R * 0.1, -R * 0.55); x.lineTo(0, -R * 0.1); x.lineTo(-R, 0); x.lineTo(R * 0.1, R * 0.55); x.lineTo(0, R * 0.1); x.closePath(); }); }
    else if (look === 'arrow' || look === 'spear') { const L = look === 'spear' ? R * 1.3 : R; body(() => { x.beginPath(); x.moveTo(L, 0); x.lineTo(-L * 0.5, -R * 0.55); x.lineTo(-L * 0.2, 0); x.lineTo(-L * 0.5, R * 0.55); x.closePath(); }); if (look === 'spear') { x.fillStyle = dark; x.fillRect(-L * 1.1, -2, L * 0.9, 4); x.fillStyle = col; x.fillRect(-L * 1.05, -1, L * 0.85, 2); } }
    else if (look === 'wheel') { x.fillStyle = dark; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill(); x.strokeStyle = col; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, R - 3, 0, TAU); x.stroke(); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * (R - 3), Math.sin(a) * (R - 3)); x.stroke(); } x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 3, 0, TAU); x.fill(); }
    else if (look === 'drop') { body(() => { x.beginPath(); x.moveTo(R, 0); x.quadraticCurveTo(-R * 0.2, -R * 0.7, -R * 0.6, 0); x.quadraticCurveTo(-R * 0.2, R * 0.7, R, 0); }); x.fillStyle = '#fff'; x.fillRect(-R * 0.3, -2, 3, 3); }
    else if (look === 'fire') { body(() => { x.beginPath(); x.moveTo(-R * 1.1, 0); x.quadraticCurveTo(-R * 0.2, -R * 0.9, R * 0.5, -R * 0.55); x.arc(R * 0.2, 0, R * 0.6, -1.2, 1.2); x.quadraticCurveTo(-R * 0.2, R * 0.9, -R * 1.1, 0); }); x.fillStyle = '#fff4c0'; x.beginPath(); x.arc(R * 0.25, 0, R * 0.32, 0, TAU); x.fill(); }
    else if (look === 'tile') { x.fillStyle = dark; x.fillRect(-R * 0.95, -R * 0.95, R * 1.9, R * 1.9); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? col : '#2a2430'; x.fillRect(-R * 0.8 + i * R * 0.8, -R * 0.8 + j * R * 0.8, R * 0.8, R * 0.8); } x.strokeStyle = '#ffffff'; x.lineWidth = 1; x.strokeRect(-R * 0.8, -R * 0.8, R * 1.6, R * 1.6); }
    else if (look === 'yinyang') { x.fillStyle = dark; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill(); const r = R - 2; x.fillStyle = '#f4f4ff'; x.beginPath(); x.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(0, 0, r, Math.PI / 2, Math.PI * 1.5); x.fill(); x.fillStyle = '#f4f4ff'; x.beginPath(); x.arc(0, -r / 2, r / 2, 0, TAU); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(0, r / 2, r / 2, 0, TAU); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(0, -r / 2, r / 6, 0, TAU); x.fill(); x.fillStyle = '#f4f4ff'; x.beginPath(); x.arc(0, r / 2, r / 6, 0, TAU); x.fill(); }
    else if (look === 'capsule') { body(() => { x.beginPath(); x.ellipse(0, 0, R * 1.15, R * 0.42, 0, 0, TAU); }); x.fillStyle = '#ffffff'; x.fillRect(-R * 0.55, -R * 0.18, R * 0.9, R * 0.16); }
    else if (look === 'lantern') { x.fillStyle = dark; x.fillRect(-R * 0.7, -R, R * 1.4, R * 2); x.fillStyle = col; x.fillRect(-R * 0.6, -R * 0.85, R * 1.2, R * 1.7); x.fillStyle = '#fff0c0'; x.fillRect(-R * 0.35, -R * 0.5, R * 0.7, R); x.fillStyle = '#3a1a10'; x.fillRect(-R * 0.7, -R, R * 1.4, 3); x.fillRect(-R * 0.7, R - 3, R * 1.4, 3); }
    else { x.fillStyle = dark; x.beginPath(); x.arc(0, 0, R * 0.8, 0, TAU); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(0, 0, R * 0.62, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-R * 0.2, -R * 0.2, R * 0.25, 0, TAU); x.fill(); }
  });
}
const SPIN = new Set(['star', 'shuriken', 'wheel', 'flower', 'twirl', 'tile', 'yinyang']), STILL = new Set(['bubble', 'orb', 'lantern']);
const LOOKS = new Set(['star', 'shuriken', 'bubble', 'twirl', 'wave', 'note', 'petal', 'leaf', 'flower', 'bolt', 'arrow', 'spear', 'wheel', 'drop', 'fire', 'lantern', 'orb', 'capsule', 'tile', 'yinyang']);

/* ====================================================================== props */
const PROPS = {
  house(ctx, d) { const w = d.w || 120, h = d.h || 70, wall = ['#4a3a4a', '#3e3a52', '#4a4038'][d.v || 0], roof = ['#7a2a2a', '#2a3a6a', '#2a4a3a', '#5a2a5a'][d.r || 0];
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-w / 2, -4, w, 8); ctx.fillStyle = wall; ctx.fillRect(-w / 2 + 8, -h, w - 16, h); ctx.fillStyle = '#ffcf7a'; for (let k = 0; k < 2; k++) ctx.fillRect(-w / 2 + 20 + k * (w - 56), -h + 20, 16, 16); ctx.fillStyle = '#2a1a14'; ctx.fillRect(-10, -30, 20, 30);
    ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(-w / 2 - 8, -h); ctx.lineTo(-w / 2 + 14, -h - 30); ctx.lineTo(w / 2 - 14, -h - 30); ctx.lineTo(w / 2 + 8, -h); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(-w / 2 + 14, -h - 30, w - 28, 5); },
  plantern(ctx, d, T) { ctx.fillStyle = '#2a1a14'; ctx.fillRect(-2, -40, 4, 40); ctx.fillRect(-2, -42, 14, 3); const sw = Math.sin(T * 2 + d.x) * 2; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; ctx.drawImage(glowSprite(d.c || '#ff9a5a'), 10 + sw - 30, -70, 60, 60); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.fillStyle = d.c || '#ff6a4a'; ctx.fillRect(4 + sw, -38, 12, 16); ctx.fillStyle = '#ffe0a0'; ctx.fillRect(7 + sw, -34, 6, 8); },
  bamboo(ctx, d, T) { const sw = Math.sin(T * 1.4 + d.x * 3) * 2; for (let k = 0; k < 3; k++) { const x = (k - 1) * 6, h = 40 + ((d.x * 7 + k * 13) % 20); ctx.fillStyle = '#3a6a2a'; ctx.fillRect(x - 2 + sw * (k / 3), -h, 5, h); ctx.fillStyle = '#5a9a3a'; for (let y = -h + 8; y < 0; y += 12) ctx.fillRect(x - 3 + sw * (k / 3), y, 7, 2); ctx.fillStyle = '#4a8a3a'; ctx.beginPath(); ctx.ellipse(x + 6 + sw, -h + 4, 7, 2.5, -0.5, 0, TAU); ctx.fill(); } },
  rose(ctx) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 0, 70, 26, 0, 0, TAU); ctx.fill(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; ctx.fillStyle = i % 2 ? '#a02a5a' : '#c8386a'; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 40, Math.sin(a) * 15 - 4, 30, 14, a, 0, TAU); ctx.fill(); } for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.4; ctx.fillStyle = '#e04a7a'; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 20, Math.sin(a) * 8 - 6, 18, 9, a, 0, TAU); ctx.fill(); } ctx.fillStyle = '#3a8a3a'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 76, 6, 18, 7, s * 0.3, 0, TAU); ctx.fill(); } },
  torii(ctx, d) { const s = d.s || 1; ctx.save(); ctx.scale(s, s); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(-46, -3, 92, 6); ctx.fillStyle = '#a81e22'; ctx.fillRect(-34, -84, 9, 84); ctx.fillRect(25, -84, 9, 84); ctx.fillRect(-42, -66, 84, 7); ctx.fillStyle = '#2a1414'; ctx.fillRect(-52, -92, 104, 9); ctx.fillStyle = '#c8282c'; ctx.fillRect(-48, -88, 96, 6); ctx.fillStyle = '#2a1414'; ctx.fillRect(-36, -2, 13, 4); ctx.fillRect(23, -2, 13, 4); ctx.restore(); },
  tourou(ctx, d, T) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 0, 16, 6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#6a6a7a'; ctx.fillRect(-10, -6, 20, 6); ctx.fillRect(-4, -26, 8, 20); ctx.fillRect(-10, -36, 20, 10); ctx.fillStyle = '#8a8a9a'; ctx.beginPath(); ctx.moveTo(-16, -36); ctx.lineTo(0, -48); ctx.lineTo(16, -36); ctx.fill(); ctx.fillStyle = `rgba(255,${200 + Math.sin(T * 3 + d.x) * 30 | 0},120,.95)`; ctx.fillRect(-6, -34, 12, 6); },
  ptree(ctx, d, T) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, 0, 60, 18, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#3a2430'; ctx.fillRect(-9, -80, 18, 80); for (const [x, y, r] of [[-30, -100, 40], [30, -96, 38], [0, -130, 44], [-44, -70, 26], [44, -72, 26]]) { ctx.fillStyle = '#5a2a8a'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.fillStyle = '#8a4ac8'; ctx.beginPath(); ctx.arc(x - r * 0.2, y - r * 0.25, r * 0.6, 0, TAU); ctx.fill(); } ctx.fillStyle = '#e0b8ff'; for (let k = 0; k < 6; k++) { const ph = (T * 0.3 + k / 6) % 1; ctx.globalAlpha = 1 - ph; ctx.fillRect(-50 + k * 20, -60 + ph * 60, 4, 4); } ctx.globalAlpha = 1; },
  grave(ctx) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(-14, -3, 28, 6); ctx.fillStyle = '#5a5a6a'; ctx.fillRect(-10, -30, 20, 30); ctx.fillStyle = '#7a7a8a'; ctx.fillRect(-10, -30, 20, 5); ctx.fillStyle = '#3a3a48'; ctx.fillRect(-2, -24, 4, 14); ctx.fillStyle = '#e8a0c8'; ctx.fillRect(-14, -6, 5, 5); ctx.fillRect(9, -6, 5, 5); },
  rice(ctx, d, T) { const sw = Math.sin(T * 1.5 + d.x + d.y) * 2; ctx.strokeStyle = '#6aa04a'; ctx.lineWidth = 2; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 3, 0); ctx.lineTo(k * 4 + sw, -16 - Math.abs(k) * 2); ctx.stroke(); } ctx.lineWidth = 1; },
  hall(ctx, d, T) { const w = 300, h = 120; ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-w / 2, -6, w, 12); ctx.fillStyle = '#4a2a22'; ctx.fillRect(-w / 2 + 20, -h, w - 40, h); ctx.fillStyle = '#a81e22'; for (const x of [-120, -60, 50, 110]) ctx.fillRect(x, -h, 10, h); ctx.fillStyle = '#2a1a14'; ctx.fillRect(-40, -80, 80, 80); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.4 + Math.sin(T * 2) * 0.1; ctx.drawImage(glowSprite('#ffb070'), -60, -110, 120, 120); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.fillStyle = '#2a1a2a'; ctx.beginPath(); ctx.moveTo(-w / 2 - 20, -h); ctx.quadraticCurveTo(0, -h - 40, w / 2 + 20, -h); ctx.lineTo(w / 2 - 10, -h - 60); ctx.lineTo(-w / 2 + 10, -h - 60); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#5a3a5a'; ctx.fillRect(-w / 2 + 10, -h - 64, w - 20, 8); },
  stall(ctx, d) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(-34, -3, 68, 6); ctx.fillStyle = '#5a3a22'; ctx.fillRect(-30, -24, 60, 24); ctx.fillStyle = '#3a2414'; ctx.fillRect(-30, -56, 4, 32); ctx.fillRect(26, -56, 4, 32); for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? '#f0e8d8' : (d.c || '#c23b3b'); ctx.fillRect(-36 + k * 12, -62, 12, 12); } ctx.fillStyle = '#ffd34d'; for (let k = 0; k < 4; k++) ctx.fillRect(-22 + k * 12, -20, 6, 6); },
  scarecrow(ctx, d, T) { const sw = Math.sin(T * 1.2 + d.x) * 0.06; ctx.save(); ctx.rotate(sw); ctx.fillStyle = '#5a3a22'; ctx.fillRect(-2, -50, 4, 50); ctx.fillRect(-20, -38, 40, 4); ctx.fillStyle = '#c8a05a'; ctx.beginPath(); ctx.arc(0, -52, 8, 0, TAU); ctx.fill(); ctx.fillStyle = '#8a6a3a'; ctx.beginPath(); ctx.moveTo(-14, -56); ctx.lineTo(0, -66); ctx.lineTo(14, -56); ctx.fill(); ctx.fillStyle = '#3a5a8a'; ctx.fillRect(-10, -36, 20, 18); ctx.restore(); },
  barrelx(ctx) { ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0, 2, 13, 5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#2a1a10'; ctx.fillRect(-11, -26, 22, 28); ctx.fillStyle = '#7a4a26'; ctx.fillRect(-9, -24, 18, 24); ctx.fillStyle = '#3a3a40'; ctx.fillRect(-10, -20, 20, 3); ctx.fillRect(-10, -8, 20, 3); ctx.fillStyle = '#c8a878'; ctx.fillRect(-1, -42, 2, 18); },
};

/* ====================================================================== status of the realm shrine */
const SHRINE_WAKE = 120, WISP_CUT = 15;

export function installMoonlight(Game, K) {
  const P = Game.prototype, { DECOR, TS, drain, rollUnique, rollKind, rollRarity } = K;
  Object.assign(DECOR, Object.fromEntries(Object.entries(PROPS).map(([k, f]) => [k, (ctx, d, T, g) => f(ctx, d, T, g)])));
  const say = (g, who, txt, col = '#ffd8f0') => g.say(`${who}: ${txt}`, col);
  const enchant = (id, lt = 6, boost = 0.5) => { const q = rollRarity(lt, boost); return q ? `${id}@${q}:${Math.floor(rand(1, 999999))}` : id; };

  /* ---------------- enemy behaviour ---------------- */
  ENEMIES.mantis.brain = (g, e, dt, p, d) => {
    e.mt = (e.mt ?? rand(2, 5)) - dt; if (e.mt <= 0) { e.mt = 5; e.mode = !e.mode; } e.ai = e.mode ? 'wander' : 'chase';
    if (!e.aggro || d > 10) return false;
    e.mcd = (e.mcd ?? 1.2) - dt; if (e.mcd > 0) return false;
    const F = { dmg: 45, col: '#9aff5a', look: 'leaf', src: 'Colossal Mantis' }, a = Math.atan2(p.y - e.y, p.x - e.x), nx = -Math.sin(a), ny = Math.cos(a);
    if (!e.mode) { e.mcd = 1.7; for (const k of [-2, -1, 1, 2]) conv(g, F, e.x + nx * k * 0.9, e.y + ny * k * 0.9, p.x, p.y, 1.1, { st: ['exposed', 3], look: 'spear' }); } // converge on where you stand
    else { e.mcd = 1.4; fan(g, F, e.x, e.y, a, 5, 0.9, 6.5, { look: 'wave', dmg: 50 }); }
    return false;
  };
  ENEMIES.mantis.onDeath = (g, e) => { if (g.area.type === 'realm' && Math.random() < 0.15) { g.openDungeonPortal(e.x, e.y, 'village'); g.say('The Colossal Mantis drops a Moonlight Village portal!', DUNGEONS.village.color); } };

  // Alluring Blossom: a rooted flower that cycles through leeching patterns, ringed by 4 Blooms that can only be stunned
  ENEMIES.blossom.brain = (g, e, dt, p, d) => {
    if (d > 16) return true; e.aggro = true;
    const F = (e.F ||= { e, S: {}, dmg: 50, col: '#ff7ab8', look: 'petal', src: 'Alluring Blossom', leech: e, rate: 1 }); F.leech = e;
    e.pk = (e.pk ?? 0) - dt; if (e.pk <= 0) { e.pk = 5; e.pat = Math.floor(rand(0, BLOSSOM.length)); F.S = {}; }
    BLOSSOM[e.pat ?? 0](g, F, dt); return true;
  };
  ENEMIES.blossom.onDeath = (g, e) => {
    for (const b of g.enemies) if (b.mom === e) b.dead = true;
    const a = g.area; if (a.decor) a.decor = a.decor.filter((q) => q.owner !== e);
    g.openDungeonPortal(e.x, e.y + 1.5, 'village'); g.say('The Alluring Blossom wilts, revealing a Moonlight Village portal!', DUNGEONS.village.color);
    if (g.area.type === 'realm') g.bossQueue.push({ id: 'blossom', t: 300, rid: e.rid });
  };
  ENEMIES.bloom.brain = (g, e, dt) => {
    const m = e.mom; if (!m || m.dead) { e.dead = true; return true; }
    e.ang = (e.ang || 0) + 0.5 * dt; e.x = m.x + Math.cos(e.ang) * 4.6; e.y = m.y + Math.sin(e.ang) * 4.6;
    if (e.off > 0) { e.off -= dt; if (e.off <= 0) { e.hp = e.max; g.burst(e.x, e.y, '#ffb0d8', 10, 3); } return true; }
    if (Math.hypot(g.p.x - e.x, g.p.y - e.y) > 18) return true;
    const F = (e.F ||= { e, S: {}, dmg: 40, col: '#ffb0d8', look: 'petal', src: 'Bloom' }); F.leech = m;
    if (every(F.S, 'tr', 0.45, dt)) sh(g, F, e.x, e.y, 0, 0, { life: 2.6 });
    if (every(F.S, 'in', 1.7, dt, rand(0.2, 1.6))) fan(g, F, e.x, e.y, Math.atan2(m.y - e.y, m.x - e.x), 3, 0.5, 5, { look: 'flower', life: 2.2 });
    return true;
  };
  ENEMIES.bloom.onDmg = (g, e, raw, silent, pure) => {
    if (e.off > 0) return 0; const d = pure ? raw : Math.max(raw - e.def.def, raw * 0.15); e.hp -= d; e.flash = 0.1; if (!silent) g.text(e.x, e.y - 0.8, Math.round(d), '#ffe27a');
    if (e.hp <= 0) { e.off = 8; e.hp = 1; g.burst(e.x, e.y, '#ffb0d8', 14, 4); g.text(e.x, e.y - 1, 'disabled', '#ffb0d8'); } return d;
  };
  ENEMIES.bloom.mini = false;

  // Ethereal Shrine
  ENEMIES.eshrine.brain = (g, e, dt, p, d) => {
    const R = e.R; if (!R || R.state !== 'fight') return true; e.aggro = true; e.stun = 0;
    if (!e.F) e.F = { e, S: {}, cx: e.x, cy: e.y, H: 12, dmg: 60, col: '#ff9a4a', look: 'fire', src: 'Ethereal Shrine', rate: 1 };
    const F = e.F, ratio = e.hp / e.max, ph = ratio > 0.85 ? 0 : ratio > 0.4 ? 1 : 2;
    R.spin = (R.spin || 0) + dt; R.spirits.forEach((s, i) => { const a = (s.inner ? 0.6 : -0.4) * R.spin + s.a0, r = s.inner ? 4 : 11.5; s.x = e.x + Math.cos(a) * r; s.y = e.y + Math.sin(a) * r; s.on = ph >= 1; });
    const L = R.lantern, la = R.spin * (TAU / 26); L.x = e.x + Math.cos(la) * 7.5; L.y = e.y + Math.sin(la) * 7.5;
    // the lantern weakens its defences while you stand at it: Armored off (3s), then Curse (6s), then Armor Broken (9s)
    e.armorT = L.hold >= 3 ? 0 : 1; e.curse = L.hold >= 6 ? 0.25 : 0; e.abroken = L.hold >= 9 ? 0.25 : 0; R.weak = L.hold >= 9 ? 3 : L.hold >= 6 ? 2 : L.hold >= 3 ? 1 : 0;
    if (ph > (R.ph ?? 0)) { R.ph = ph; e.invT = 2.5; g.burst(e.x, e.y, '#ffe0b0', 40, 7); g.announce(ph === 1 ? 'The shrine spirits awaken!' : 'The Ethereal Shrine calls the spirits home!'); }
    if (e.invT > 0) { e.invT -= dt; return true; }
    if (d > 32) return true;
    SHRINE.p1(g, F, dt); if (R.ph >= 1) R.spirits.forEach((s, i) => SHRINE.spirit(g, F, dt, s, i)); if (R.ph >= 2) SHRINE.p3(g, F, dt);
    return true;
  };
  ENEMIES.eshrine.onDmg = (g, e, raw, silent) => { const R = e.R; if (!R || R.state !== 'fight' || e.invT > 0) { if (!silent) g.text(e.x, e.y - 1.6, R?.state === 'fight' ? 'invulnerable' : 'dormant', '#cfe0ff'); return 0; } return undefined; };
  ENEMIES.eshrine.onDeath = (g, e) => { const R = e.R; if (R) { R.state = 'dead'; R.spirits = []; } g.drainShots(); g.openDungeonPortal(e.x, e.y, 'village'); g.announce('The Ethereal Shrine collapses into a portal to the Moonlight Village!'); };

  // dancers and Kitsune Umi: their health never drops; damage only speeds up the meter during Damage phases
  for (const id of ['genji', 'kaguya', 'miko', 'kitsune']) {
    ENEMIES[id].brain = () => true;
    ENEMIES[id].onDmg = (g, e, raw, silent) => {
      const D = g.area.vil?.dance; if (!D || D.boss !== e || D.phase?.kind !== 'dmg' || D.gap > 0) { if (!silent) g.text(e.x, e.y - 1.3, 'immune', '#cfe0ff'); return 0; }
      D.acc += raw; e.flash = 0.1; if (!silent) g.text(e.x + rand(-0.3, 0.3), e.y - 1.2, Math.round(raw), '#ffe27a'); return raw;
    };
  }
  ENEMIES.moonbell.brain = () => true;
  ENEMIES.moonbell.mini = false;
  ENEMIES.moonbell.onDmg = (g, e) => { const V = g.area.vil; e.flash = 0.15; if (!V) return 0; if (V.consent && !V.challenge && !V.danceDone) { V.challenge = true; g.burst(e.x, e.y, '#ffd34d', 30, 6); g.shake = 0.3; g.announce('DONG! Challenge Mode: Pet Stasis for the whole dance, and an extra loot bag when it ends.'); } else g.text(e.x, e.y - 0.8, 'dong', '#ffd34d'); return 0; };

  /* ---------------- extra bullet movement ---------------- */
  P.mlMove = function (b, dt) {
    const m = b.m, p = this.p; if (m.a === undefined) m.a = Math.atan2(b.dy, b.dx);
    if (m.circ && !m.orbit && b.age >= m.circ.at) { const c = m.circ.c; m.orbit = { c, r: Math.hypot(b.x - c.x, b.y - c.y), a: Math.atan2(b.y - c.y, b.x - c.x), w: m.circ.w }; }
    if (m.orbit && (!m.delay || b.age >= m.delay)) { const o = m.orbit, c0 = o.c; if (o.a == null) o.a = Math.atan2(b.y - c0.y, b.x - c0.x); if (o.r == null) o.r = Math.hypot(b.x - c0.x, b.y - c0.y); o.a += o.w * dt; o.r += (o.dr || 0) * dt; const c = o.c; b.x = c.x + Math.cos(o.a) * o.r; b.y = c.y + Math.sin(o.a) * o.r; b.vx = -Math.sin(o.a) * o.w; b.vy = Math.cos(o.a) * o.w; if (o.r < 0) b.life = 0; }
    else if (!m.delay || b.age >= m.delay) {
      if (m.delay && !m.rel) { m.rel = 1; if (m.aim) m.a = Math.atan2(p.y - b.y, p.x - b.x); if (m.go !== undefined) b.spd = m.go; }
      if (m.acc) b.spd = Math.max(m.min ?? 0, Math.min(m.max ?? 40, b.spd + m.acc * dt));
      if (m.av) m.a += m.av * dt;
      if (m.ret && !m.rd && b.age >= m.ret) { m.rd = 1; m.a += Math.PI; }
      if (m.turnAt && !m.td && b.age >= m.turnAt) { m.td = 1; m.a += m.turnBy ?? Math.PI / 2; } // a sharp turn (speed kept)
      if (m.redir && !m.rd2 && b.age >= m.redir) { m.rd2 = 1; m.a = Math.atan2(p.y - b.y, p.x - b.x); if (m.redirSpd) b.spd = m.redirSpd; }
      if (m.stop && b.age >= m.stop) b.spd = 0;
      b.vx = Math.cos(m.a) * b.spd; b.vy = Math.sin(m.a) * b.spd + (m.grav ? m.grav * b.age : 0); b.x += b.vx * dt; b.y += b.vy * dt;
    }
    const src = { dmg: b.dmg, col: b.col, look: b.look, src: b.src };
    if (m.emit) { m.et = (m.et ?? m.emit.every) - dt; if (m.et <= 0) { m.et += m.emit.every; m.eo = (m.eo || 0) + (m.emit.rot || 0); ring(this, { ...src, dmg: m.emit.dmg || b.dmg * 0.8 }, b.x, b.y, m.emit.n, m.emit.spd, m.eo, { look: m.emit.look, col: m.emit.col, life: m.emit.life || 4 }); } }
    if (m.trail) { m.tt = (m.tt ?? m.trail.every) - dt; if (m.tt <= 0) { m.tt += m.trail.every; sh(this, src, b.x, b.y, 0, 0, { look: m.trail.look || b.look, col: m.trail.col || b.col, life: m.trail.life, dmg: b.dmg * 0.8 }); } }
    if (m.split && b.age >= m.split.at) { const s = m.split; b.life = 0; for (let k = 0; k < s.n; k++) sh(this, src, b.x, b.y, m.a + (s.n > 1 ? (k / (s.n - 1) - 0.5) * 2 * s.spread : 0), b.spd, { life: 3 }); }
  };
  P.mlShot = function (ctx, b, sx, sy) {
    if (!LOOKS.has(b.look)) return false;
    const spr = shotSprite(b.look, b.col, Math.round((b.sz || 1) * 4) / 4), h = spr.width / 2;
    if (STILL.has(b.look)) { ctx.drawImage(spr, sx - h, sy - h); return true; }
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(SPIN.has(b.look) ? b.age * 5 + b.ox : Math.atan2(b.vy, b.vx) || 0); ctx.drawImage(spr, -h, -h); ctx.restore(); return true;
  };
  P.drainShots = function () { drain(this.eshots, this.pools.eshot); this.hazards = []; this.teles = []; };

  /* ---------------- terrain ---------------- */
  P.mlStone = (v) => speckle('mstone', '#26242e', [['#32303c', 22], ['#1c1a24', 14], ['#4a4458', 3]], v);
  P.mlTile = function (x, a, idx, t, v, px, py, tx, ty, water) {
    const f = a.ft[idx];
    if (t === 2 || (t === 1 && f === 9)) { water.push(tx, ty); return; }
    if (t !== 0) { x.drawImage(voidTile(v), px, py); return; }
    if (f === 7) { x.drawImage(voidTile(v), px, py); x.fillStyle = 'rgba(40,50,80,.18)'; x.fillRect(px, py, TS, TS); return; } // the hidden paths barely show
    if (f === 3) { x.drawImage(plankSprite(v), px, py); return; }
    if (f === 4) { x.drawImage(speckle('vgrass', '#16301e', [['#1e3a26', 24], ['#0e2416', 14], ['#3a6a3a', 3]], v), px, py); return; }
    if (f === 2) { x.drawImage(speckle('vdirt', '#3a3028', [['#463a30', 20], ['#2a2420', 14]], v), px, py); return; }
    if (f === 8) { x.drawImage(speckle('vdyke', '#3a3424', [['#4a422e', 20], ['#2a261a', 12], ['#5a8a3a', 4]], v), px, py); return; }
    x.drawImage(floorSprite(f === 5 ? '#5a3a2c' : f === 6 ? '#3a3a52' : '#4a4858', v), px, py);
    if (ty > 0 && a.tiles[idx - a.W] === 1 && a.ft[idx - a.W] !== 9) { x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(px, py, TS, 8); }
  };

  /* ---------------- realm: Blossom, Shrine and wisps ---------------- */
  P.spawnBlossom = function (x, y, rid) {
    for (let k = 0; k < 40 && this.safeAt(x, y, 7); k++) { const q = this.openSpot({ x, y }, 4, 16); if (q) { x = q.x; y = q.y; } } // keep its Blooms clear of beacon plazas
    const e = this.spawnEnemy('blossom', x, y); e.rid = rid; x = e.x; y = e.y; (this.area.decor ||= []).push({ k: 'rose', x, y: y + 0.4, owner: e });
    for (let i = 0; i < 4; i++) { const b = this.spawnEnemy('bloom', x, y); b.mom = e; b.ang = (i / 4) * TAU; b.rid = rid; }
    return e;
  };
  const origPop = P.populateRealm;
  P.populateRealm = function () { origPop.call(this); this.placeShrine(); };
  P.placeShrine = function () {
    const a = this.area, cand = this.regions.filter((r) => r.def.zone === 2 || r.def.zone === 3); if (!cand.length) return;
    let s = null; for (let k = 0; k < 60 && !s; k++) { const r = pick(cand), q = this.openSpot(r, 8, 18); if (q && !this.safeAt(q.x, q.y, 14) && Math.hypot(q.x - r.x, q.y - r.y) > 8) s = q; }
    if (!s) return;
    for (let ty = Math.floor(s.y - 10); ty <= s.y + 10; ty++) for (let tx = Math.floor(s.x - 10); tx <= s.x + 10; tx++) if (tx > 1 && ty > 1 && tx < a.W - 2 && ty < a.H - 2 && (tx + 0.5 - s.x) ** 2 + (ty + 0.5 - s.y) ** 2 <= 100) a.tiles[ty * a.W + tx] = 6; // dark stone
    a.decor ||= []; for (let k = 0; k < 64; k++) { const an = (k / 64) * TAU, r = 10.6 + (k % 3) * 0.3; a.decor.push({ k: 'bamboo', x: s.x + Math.cos(an) * r, y: s.y + Math.sin(an) * r }); }
    const e = this.spawnEnemy('eshrine', s.x, s.y); e.x = s.x; e.y = s.y; e.seenMap = true;
    e.R = { state: 'dormant', wake: SHRINE_WAKE, wisps: [], wt: 2, lantern: { x: s.x, y: s.y, r: 2.4, glow: 0, hold: 0, near: false }, spirits: [0, 1, 2, 3, 4, 5].map((i) => ({ inner: i < 3, a0: ((i % 3) / 3) * TAU, x: s.x, y: s.y, on: false })) };
    a.mlShrine = e;
  };
  P.mlRealm = function (dt) {
    const e = this.area.mlShrine; if (!e || e.dead) return; const R = e.R, p = this.p;
    if (R.state !== 'dormant') return;
    R.wake -= dt; R.wt -= dt;
    if (R.wt <= 0 && R.wisps.length < 12) { R.wt = 3; for (let k = 0; k < 20; k++) { const q = this.openSpot(Math.random() < 0.7 ? p : e, 8, 30); if (!q) continue; const z = this.regionAt(q.x, q.y); if (z && (z.def.zone === 2 || z.def.zone === 3)) { R.wisps.push({ x: q.x, y: q.y, ph: rand(0, TAU) }); break; } } }
    for (const w of R.wisps) {
      w.ph += dt; const dx = e.x - w.x, dy = e.y - w.y, dd = Math.hypot(dx, dy) || 1; w.x += (dx / dd) * 0.55 * dt + Math.cos(w.ph * 1.3) * 0.4 * dt; w.y += (dy / dd) * 0.55 * dt + Math.sin(w.ph) * 0.4 * dt;
      if (Math.hypot(w.x - p.x, w.y - p.y) < 1) { w.got = 'you'; R.wake -= WISP_CUT; this.burst(w.x, w.y, '#cfe8ff', 14, 3); this.text(p.x, p.y - 1, `wisp: shrine wakes in ${Math.max(0, Math.ceil(R.wake))}s`, '#cfe8ff'); }
      else if (dd < 1.8) { w.got = 'shrine'; R.wake -= WISP_CUT; this.burst(e.x, e.y, '#cfe8ff', 10, 3); }
    }
    R.wisps = R.wisps.filter((w) => !w.got);
    if (R.wake <= 0) { R.state = 'fight'; R.wisps = []; e.aggro = true; this.burst(e.x, e.y, '#cfe8ff', 50, 8); this.marks.push({ x: e.x, y: e.y, t: 90 }); this.announce('The Ethereal Shrine awakens! Stand by its lantern to break its defences.'); }
  };

  /* ---------------- lanterns ---------------- */
  P.mlLanterns = function () {
    const out = [], a = this.area, e = a.mlShrine; if (a.type === 'realm' && e && !e.dead && e.R.state === 'fight') out.push(e.R.lantern);
    const V = a.vil; if (V) { if (V.warm) out.push(V.warm.L); if (V.trial) out.push(V.trial.L); if (V.dance?.L && V.dance.phase && V.dance.phase.kind !== 'dmg' && !(V.dance.gap > 0)) out.push(V.dance.L); }
    return out;
  };
  const lanternTick = (g, L, dt) => {
    const p = g.p; L.near = Math.hypot(p.x - L.x, p.y - L.y) < L.r;
    if (L.near) { L.glow = Math.min(1, L.glow + dt / 4); L.hold += dt; p.st.healing = Math.max(p.st.healing, 0.3); p.st.bleeding = 0; } else { L.glow = Math.max(0, L.glow - dt * 0.8); L.hold = Math.max(0, L.hold - dt * 2.5); }
  };
  const drawLantern = (ctx, L, T) => {
    const k = L.glow; ctx.strokeStyle = `rgba(255,214,140,${0.25 + k * 0.5})`; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.arc(0, 0, L.r * TS, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + k * 0.55; const gs = 90 + k * 90; ctx.drawImage(glowSprite('#ffc070'), -gs / 2, -gs / 2 - 26, gs, gs); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.fillStyle = '#2a1a14'; ctx.fillRect(-2, -10, 4, 22); ctx.fillStyle = '#c8382c'; ctx.fillRect(-11, -44, 22, 30); ctx.fillStyle = `rgb(255,${200 + Math.round(k * 50)},${120 + Math.round(k * 100)})`; ctx.fillRect(-7, -40, 14, 22); ctx.fillStyle = '#2a1414'; ctx.fillRect(-12, -46, 24, 4); ctx.fillRect(-12, -16, 24, 4);
    if (L.near) { ctx.fillStyle = '#fff'; ctx.font = '600 12px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.fillText('lit', 0, -52); }
  };

  /* ---------------- friendly spirits (village uniques) ---------------- */
  const SPIRIT_COL = { blue: '#6ab8ff', yellow: '#ffd84a', pink: '#ff8ad0', fire: '#ff8a4a' };
  P.summonSpirit = function (kind, minLvl = 1, life = 6) {
    (this.allies ||= []).push({ kind, x: this.p.x, y: this.p.y, t: life, max: life, min: minLvl, lvl: minLvl, a: rand(0, TAU), zt: 0, ft: 0.4, nt: 1.5, hits: [] });
    if (this.allies.length > 8) this.allies.shift(); this.burst(this.p.x, this.p.y, SPIRIT_COL[kind], 16, 4);
  };
  P.mlAllies = function (dt) {
    const L = this.allies; if (!L || !L.length) return; const p = this.p, kinds = new Set(L.map((s) => s.kind)), syn = Math.min(3, kinds.size);
    L.forEach((s, i) => {
      s.t -= dt; s.lvl = Math.max(s.min, syn); s.a += dt * 1.4;
      if (s.kind === 'fire') { let tg = null, bd = 8; for (const e of this.enemies) { if (e.dead || e.def.mini === false) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; tg = e; } }
        const tx = tg ? tg.x + Math.cos(s.a) * 2.2 : p.x + Math.cos(s.a) * 1.8, ty = tg ? tg.y + Math.sin(s.a) * 2.2 : p.y + Math.sin(s.a) * 1.8, dx = tx - s.x, dy = ty - s.y, dd = Math.hypot(dx, dy) || 1, v = Math.min(dd, 7 * dt); s.x += (dx / dd) * v; s.y += (dy / dd) * v;
        if (tg) { s.ft -= dt; if (s.ft <= 0) { s.ft = 0.8; const a = Math.atan2(tg.y - s.y, tg.x - s.x); for (const o of [-0.2, 0, 0.2]) this.addShot(s.x, s.y, Math.cos(a + o) * 14, Math.sin(a + o) * 14, a + o, rand(150, 200), 0.5, 1, '#ff8a4a', 'orb'); }
          if (s.lvl >= 2) { s.nt -= dt; if (s.nt <= 0) { s.nt = 2.5; for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; this.addShot(s.x, s.y, Math.cos(a) * 10, Math.sin(a) * 10, a, rand(70, 100), 0.4, 1, '#ffb05a', 'orb'); } } } }
        return; }
      const tx = p.x + Math.cos(s.a + (i * TAU) / L.length) * 1.6, ty = p.y + Math.sin(s.a + (i * TAU) / L.length) * 1.6; s.x += (tx - s.x) * Math.min(1, dt * 6); s.y += (ty - s.y) * Math.min(1, dt * 6);
      s.zt -= dt; if (s.zt > 0) return; s.zt = 0.25; s.hits = [];
      const dps = 150 + (s.kind !== 'pink' ? (s.lvl >= 3 ? 200 : s.lvl >= 2 ? 100 : 0) : 0), near = [];
      for (const e of this.enemies) if (!e.dead && e.def.mini !== false && Math.hypot(e.x - s.x, e.y - s.y) < 3) near.push(e);
      near.slice(0, 3).forEach((e) => { this.damageEnemy(e, dps * 0.25, true); if (s.kind === 'blue') e.slow = Math.max(e.slow || 0, 1); if (s.kind === 'yellow') e.curse = Math.max(e.curse || 0, 1); s.hits.push(e); });
      if (s.kind === 'pink' && Math.hypot(p.x - s.x, p.y - s.y) < 3) { p.st.healing = Math.max(p.st.healing, 0.5); if (s.lvl >= 2) p.hp = Math.min(this.stats().hp, p.hp + (s.lvl >= 3 ? 20 : 10) * 0.25); }
    });
    this.allies = L.filter((s) => s.t > 0);
  };
  const drawSpirit = (ctx, s, T, at) => at(s.x, s.y, () => {
    const c = SPIRIT_COL[s.kind], bob = Math.sin(T * 5 + s.a) * 3, k = Math.min(1, s.t);
    ctx.globalAlpha = k; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glowSprite(c), -24, -44 + bob, 48, 48); ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, -20 + bob, 8, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-8, -18 + bob); ctx.quadraticCurveTo(0, -2 + bob, 6 * Math.sin(T * 6), -4 + bob); ctx.quadraticCurveTo(0, -10 + bob, 8, -18 + bob); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(-4, -22 + bob, 2, 3); ctx.fillRect(2, -22 + bob, 2, 3); for (let i = 1; i < s.lvl; i++) ctx.fillRect(-6 + i * 4, -34 + bob, 2, 2); ctx.globalAlpha = 1;
  });

  /* ---------------- modal abilities (hold Space 0.75s to switch), Elegant Parasol charges, Rain Maker ---------------- */
  const modalOf = (g) => { const id = g.char.eq[1], k = id && id[0] === 'u' ? id.split('@')[0].slice(2) : null; return k === 'taikodrums' || k === 'tezutsu' ? k : null; };
  P.mlAbility = function () {
    if (this._bypass) return false;
    const id = this.char.eq[1], k = id && id[0] === 'u' ? id.split('@')[0].slice(2) : null;
    if (k === 'rainmaker') return true; // Rain Maker works while Space is held (see uniques.js); pressing it alone does nothing
    if (k === 'parasol' && (this.parasol?.charges || 0) > 0 && this.t - this.parasol.at < 4) { this.parasolDash(); return true; }
    if (modalOf(this)) { if (!this._held) { this._held = true; this._holdT = 0; this._switched = false; } return true; }
    return false;
  };
  P.abilityUp = function () { this.abDown = false; if (!this._held) return; this._held = false; if (!this._switched) { this._bypass = true; this.ability(); this._bypass = false; } };
  P.mlHolds = function (dt) {
    if (!this._held) return; this._holdT += dt;
    if (!this._switched && this._holdT >= 0.75) { this._switched = true; const k = modalOf(this); if (!k) return; const U = UNIQUES[k], names = k === 'taikodrums' ? ['Crescendo', 'Adagio'] : ['Light Show', 'Fireworks Stockpile']; this.abMode ||= {}; this.abMode[k] = (this.abMode[k] || 0) ? 0 : 1; this.text(this.p.x, this.p.y - 1.2, names[this.abMode[k]], U.color); this.say(`${U.name}: ${names[this.abMode[k]]} mode.`, U.color); }
  };
  P.parasolDash = function () {
    const p = this.p, s = this.stats(), tg = this.cursorTarget(7.5), dx = tg.x - p.x, dy = tg.y - p.y, d0 = Math.max(1, Math.hypot(dx, dy)), ang = Math.atan2(dy, dx), x0 = p.x, y0 = p.y;
    let x = p.x, y = p.y; for (let t = 0; t < d0; t += 0.25) { const nx = x0 + Math.cos(ang) * t, ny = y0 + Math.sin(ang) * t; if (this.solid(nx, ny)) break; x = nx; y = ny; }
    p.x = x; p.y = y; const P2 = this.parasol; P2.charges--; P2.at = this.t; if (P2.charges <= 0) p.abCd = 4;
    const am = this.am(); for (let k = 0; k < 14; k++) { const u = k / 13, sx = x0 + (x - x0) * u, sy = y0 + (y - y0) * u, side = k % 2 ? 1 : -1, a = ang + side * (Math.PI / 2) * rand(0.6, 1); const b = this.addShot(sx, sy, Math.cos(a) * 14, Math.sin(a) * 14, a, rand(200, 300) * am, 1.1, 99, '#ff9ad0', 'orb'); if (b) { b.ghost = true; b.ap = true; b.para = 3; } }
    const vit = s.vit + (this.vitBoost || 0), dmg = 600 + 22 * Math.max(0, vit - 32); this.near(x, y, 7.5, (e) => this.damageEnemy(e, dmg, false));
    this.burst(x, y, '#ff9ad0', 40, 8); this.tele({ ring: true, x, y, r: 7.5, t: 0.35, col: '255,154,208' });
    (P2.stacks ||= []).push(this.t + 10); if (P2.stacks.length > 5) P2.stacks.shift();
  };
  P.mlVitBoost = function () { const P2 = this.parasol; if (!P2?.stacks) { this.vitBoost = 0; return; } P2.stacks = P2.stacks.filter((t) => t > this.t); this.vitBoost = Math.round(this.stats().vit * 0.1 * P2.stacks.length); };

  /* ---------------- interaction, prompts, chat, dialog ---------------- */
  P.mlNpcs = function () { return this.area.vil?.npcs || []; };
  P.mlPrompt = function () {
    const p = this.p, V = this.area.vil; if (!V) return;
    for (const n of V.npcs) if (n.show !== false && Math.hypot(n.x - p.x, n.y - p.y) < 2.4) { this.nearNpc = n; this.prompt = n.prompt || `F: Talk to ${n.name}`; return; }
    this.nearNpc = null;
  };
  P.mlInteract = function () { const n = this.area.vil && this.nearNpc; if (!n || Math.hypot(n.x - this.p.x, n.y - this.p.y) > 2.6) return false; n.talk(this, n); this.ui(); return true; };
  P.dialogOpen = function (who, text, opts = null) { this.dialog = { who, text, opts }; say(this, who, text); this.ui(); };
  P.mlOpt = function (i) { const D = this.dialog; this.dialog = null; const o = D?.opts?.[i]; if (o) o[1](); this.ui(); };
  P.mlChat = function (t) {
    const V = this.area.vil; if (!V) return; const s = t.trim().toLowerCase();
    if (s === 'ready' && V.fish?.state === 'ready') { this.fishStart(); return; }
    const Q = V.question; if (!Q) return; const umi = V.npcs.find((n) => n.id === 'umi'); if (!umi || Math.hypot(umi.x - this.p.x, umi.y - this.p.y) > 10) return;
    if (this.t - Q.at < 3) { this.dialogOpen('Umi', 'Hmm? Take your time… think it over for a moment first.'); return; }
    if (Q.ans.some((a) => s.includes(a))) { V.question = null; this.dialogOpen('Umi', 'Hehe, you know me well! Hey… do you want to see something interesting?', [['Yes', () => { V.kitsune = 'ready'; umi.show = false; this.say('Umi: Then meet me in the arena. Don\'t keep me waiting~', '#ffd8f0'); }], ['No', () => { this.say('Umi: Oh… maybe some other time, then.', '#ffd8f0'); }]]); }
    else this.dialogOpen('Umi', 'That\'s not quite it… want to try again?');
  };
  P.mlEat = function () {
    const V = this.area.vil, umi = V?.npcs.find((n) => n.id === 'umi' && n.show !== false);
    if (!V || !umi || Math.hypot(umi.x - this.p.x, umi.y - this.p.y) > 4) { this.say('Umi said to eat the Tofu Delicacy near her.', '#ff8a8a'); return false; }
    if (V.dance || V.danceDone || V.skipped) { this.say('It is too late for that now.', '#ff8a8a'); return false; }
    V.leisurely = true; this.say('Umi: Yummy, right? Take it easy out there. (Leisurely mode)', '#ffd8f0'); this.burst(this.p.x, this.p.y, '#fff0d0', 20, 4); return true;
  };

  /* ---------------- leaving an area ---------------- */
  P.mlLeave = function () { this.allies = []; this.dialog = null; this.meter = null; this.nearNpc = null; if (this.mlHp) { this.mlHp = 0; this._sc = null; } };

  /* ---------------- the per-frame tick ---------------- */
  P.mlTick = function (dt) {
    const a = this.area; this.mlAllies(dt); this.mlHolds(dt); this.mlVitBoost();
    if (a.type === 'realm') this.mlRealm(dt);
    if (a.vil) this.mlVillage(dt);
    for (const L of this.mlLanterns()) lanternTick(this, L, dt);
  };

  /* ---------------- drawing ---------------- */
  P.mlDraw = function (ctx, at, ox, oy, layer) {
    const a = this.area, T = this.t, p = this.p, V = a.vil;
    if (layer === 'under') {
      for (const L of this.mlLanterns()) at(L.x, L.y, () => drawLantern(ctx, L, T));
      if (V) {
        if (V.trial?.done) at(VIL.skip.x, VIL.skip.y, () => { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glowSprite('#9ad8ff'), -40, -60, 80, 80); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#cfe8ff'; ctx.beginPath(); ctx.ellipse(0, -18 + Math.sin(T * 4) * 3, 9, 16, 0, 0, TAU); ctx.fill(); });
        for (const q of V.puddles || []) at(q.x, q.y, () => { const k = Math.min(1, q.t, q.age * 2); ctx.globalAlpha = k * 0.8; ctx.strokeStyle = '#cfe8ff'; ctx.lineWidth = 2; for (let r = 0; r < 3; r++) { const ph = (T * 0.8 + r / 3) % 1; ctx.beginPath(); ctx.ellipse(0, 0, 8 + ph * 26, 4 + ph * 12, 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1; ctx.lineWidth = 1; });
        for (const c of V.casts || []) { const u = Math.min(1, c.t / c.dur), x = c.x0 + (c.x1 - c.x0) * u, y = c.y0 + (c.y1 - c.y0) * u - Math.sin(u * Math.PI) * 1.2; at(x, y, () => { ctx.fillStyle = '#ff5a4a'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-2, -5, 4, 3); }); }
        for (const m of V.marks || []) at(m.x, m.y, () => { ctx.globalAlpha = Math.min(1, m.t * 2); ctx.font = '600 18px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.fillStyle = m.ok ? '#9aff9a' : m.splash ? '#cfe8ff' : '#ff5a5a'; ctx.fillText(m.txt, 0, 0); ctx.globalAlpha = 1; });
        const D = V.dance; if (D?.F) for (const q of D.F.props || []) at(q.x, q.y, () => drawProp(ctx, q, T));
        for (const q of flamesProps(V)) at(q.x, q.y, () => drawProp(ctx, q, T));
        if (D?.F?.seal) { const s = D.F.seal; ctx.fillStyle = `rgba(255,226,74,${0.12 + 0.05 * Math.sin(T * 8)})`; ctx.fillRect(s.x0 * TS + ox, s.y0 * TS + oy, (s.x1 - s.x0) * TS, (s.y1 - s.y0) * TS); }
        if (D?.F?.corners > 0) { const c = D.F.corners, A = VIL.arena; ctx.fillStyle = 'rgba(90,200,90,.22)'; for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) ctx.fillRect((sx ? A.cx + A.H - c : A.cx - A.H) * TS + ox, (sy ? A.cy + A.H - c : A.cy - A.H) * TS + oy, c * TS, c * TS); }
      }
      return;
    }
    if (layer === 'over') {
      if (V) for (const n of V.npcs) if (n.show !== false && !n.invisible) at(n.x, n.y, () => drawNpc(ctx, n, T, p));
      const e = a.mlShrine; if (a.type === 'realm' && e && !e.dead) {
        for (const w of e.R.wisps) if (Math.abs(w.x - p.x) < 22 && Math.abs(w.y - p.y) < 14) at(w.x, w.y, () => { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glowSprite('#cfe8ff'), -22, -40 + Math.sin(T * 3 + w.ph) * 4, 44, 44); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#f0f8ff'; ctx.beginPath(); ctx.arc(0, -18 + Math.sin(T * 3 + w.ph) * 4, 5, 0, TAU); ctx.fill(); });
        for (const s of e.R.spirits) if (e.R.state === 'fight') at(s.x, s.y, () => { ctx.globalAlpha = s.on ? 1 : 0.45; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glowSprite(s.on ? '#ff9a4a' : '#9ab0d0'), -26, -46, 52, 52); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = s.on ? '#ffd0a0' : '#c8d0e0'; ctx.beginPath(); ctx.arc(0, -20, 7, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; });
        if (e.R.state === 'dormant' && Math.hypot(e.x - p.x, e.y - p.y) < 24) at(e.x, e.y, () => { ctx.font = '600 13px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#cfe8ff'; ctx.fillText(`Dormant: wakes in ${Math.ceil(e.R.wake)}s`, 0, -80); });
      }
      for (const s of this.allies || []) drawSpirit(ctx, s, T, at);
      return;
    }
    // top: the Ethereal Fog around the dance arena
    if (V?.dance && !V.dance.over) {
      const A = VIL.arena, x0 = (A.x0 + 0.5) * TS + ox, y0 = (A.y0 + 0.5) * TS + oy, x1 = (A.x1 + 0.5) * TS + ox, y1 = (A.y1 + 0.5) * TS + oy, W = ctx.canvas.width, H = ctx.canvas.height, al = 0.62 + 0.06 * Math.sin(T * 1.5);
      ctx.fillStyle = `rgba(60,40,90,${al})`; ctx.fillRect(-W, -H, W * 3, y0 + H); ctx.fillRect(-W, y1, W * 3, H * 2); ctx.fillRect(-W, y0, x0 + W, y1 - y0); ctx.fillRect(x1, y0, W * 2, y1 - y0);
      ctx.strokeStyle = 'rgba(200,170,255,.5)'; ctx.lineWidth = 3; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0); ctx.lineWidth = 1;
    }
  };
  const drawProp = (ctx, q, T) => {
    if (q.k === 'drum' && q.hot) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6 + Math.sin(T * 20) * 0.3; ctx.drawImage(glowSprite('#ffd84a'), -50, -60, 100, 100); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    if (q.k === 'drum') { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 6, 20, 7, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#8a2a1e'; ctx.fillRect(-18, -22, 36, 26); ctx.fillStyle = '#f0e0c0'; ctx.beginPath(); ctx.ellipse(0, -22, 18, 7, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffd34d'; for (let k = -2; k <= 2; k++) ctx.fillRect(k * 7 - 1, -10, 2, 2); }
    else if (q.k === 'flower') { const s = q.big ? 1.6 : 1; ctx.save(); ctx.scale(s, s); ctx.rotate(T * 0.8); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; ctx.fillStyle = '#ff7ab8'; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 9, Math.sin(a) * 9, 8, 5, a, 0, TAU); ctx.fill(); } ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, TAU); ctx.fill(); ctx.restore(); }
    else if (q.k === 'moon') { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glowSprite('#fff0c0'), -60, -60, 120, 120); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#fff4d0'; ctx.beginPath(); ctx.arc(0, 0, 22, 0, TAU); ctx.fill(); ctx.fillStyle = '#e8d8a8'; ctx.beginPath(); ctx.arc(6, -4, 5, 0, TAU); ctx.fill(); }
    else if (q.k === 'fountain') { ctx.globalAlpha = 0.8; ctx.fillStyle = '#3a8ad8'; ctx.beginPath(); ctx.arc(0, 0, 30 + Math.sin(T * 3) * 2, 0, TAU); ctx.fill(); ctx.fillStyle = '#9ad8ff'; ctx.beginPath(); ctx.arc(-8, -8, 9, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    else if (q.k === 'bubble') { ctx.globalAlpha = 0.75; ctx.fillStyle = '#5ab0ff'; ctx.beginPath(); ctx.arc(0, 0, 22, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-7, -7, 6, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    else if (q.k === 'pools') { for (let k = 0; k < 3; k++) { const a = T * 0.7 + (k / 3) * TAU; ctx.globalAlpha = 0.7; ctx.fillStyle = '#5ab0ff'; ctx.beginPath(); ctx.arc(Math.cos(a) * 3 * TS, Math.sin(a) * 3 * TS, 16, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
    else if (q.k === 'pool') { ctx.globalAlpha = 0.7; ctx.fillStyle = '#5ab0ff'; ctx.beginPath(); ctx.arc(0, 0, 26, 0, TAU); ctx.fill(); ctx.fillStyle = '#bfe6ff'; ctx.beginPath(); ctx.arc(-8, -8, 7, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    else if (q.k === 'turret') { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 8, 14, 5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = q.blue ? '#2a6aff' : '#9ad8ff'; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(0, -6, 14 + (q.blue ? Math.sin(T * 14) * 2 : 0), 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-5, -11, 4, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    else if (q.k === 'warn') { ctx.fillStyle = `rgba(255,${120 + Math.round(Math.sin(T * 12) * 60)},60,.95)`; ctx.font = '700 26px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.fillText('!', 0, 8); }
    else if (q.k === 'flame') { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glowSprite('#ff8a4a'), -36, -70, 72, 72); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#4a3a3a'; ctx.fillRect(-12, -10, 24, 12); ctx.fillStyle = '#ff8a4a'; ctx.beginPath(); ctx.moveTo(-10, -10); ctx.quadraticCurveTo(0, -46 + Math.sin(T * 9) * 4, 10, -10); ctx.fill(); ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.moveTo(-5, -10); ctx.quadraticCurveTo(0, -28, 5, -10); ctx.fill(); }
  };
  const drawNpc = (ctx, n, T, p) => {
    const spr = npcSprite(n.sid || n.id, n.pal || ENEMIES[n.sid || n.id]?.pal || ['#ff8a4a', '#f4ecff', '#ffe08a'], 0.9, Math.floor(T * 2 + n.x) % 2), h = spr.height;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, h / 2 - 2, spr.width * 0.36, 6, 0, 0, TAU); ctx.fill();
    ctx.save(); const bob = n.sleep ? 0 : Math.sin(T * 2.4 + n.x) * 1.5; if (n.sleep) { ctx.translate(0, h / 2); ctx.rotate(-1.4); ctx.translate(0, -h / 2); } ctx.scale(n.x < p.x || n.sleep ? 1 : -1, 1); ctx.drawImage(spr, -spr.width / 2, -h / 2 - bob); ctx.restore();
    if (n.sleep) { ctx.fillStyle = '#e0d8ff'; ctx.font = '600 14px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; const z = (T * 0.8) % 1; ctx.globalAlpha = 1 - z; ctx.fillText('z', 18 + z * 10, -30 - z * 20); ctx.globalAlpha = 1; }
    if (n.bubble && n.bubble.t > T) { ctx.font = '600 13px "Pixelify Sans", monospace'; const tw = Math.min(260, ctx.measureText(n.bubble.txt).width), bw = tw + 16, top = -h / 2 - 40; ctx.fillStyle = 'rgba(250,246,236,.95)'; ctx.fillRect(-bw / 2, top, bw, 22); ctx.strokeStyle = '#2a1a14'; ctx.lineWidth = 2; ctx.strokeRect(-bw / 2, top, bw, 22); ctx.lineWidth = 1; ctx.fillStyle = '#2a1a14'; ctx.textAlign = 'center'; ctx.fillText(n.bubble.txt, 0, top + 15, 260); }
    ctx.font = '600 12px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe0f0'; ctx.fillText(n.name, 0, h / 2 + 14);
  };
  P.mlMini = function (x, dot) {
    const a = this.area, e = a.mlShrine;
    if (a.type === 'realm' && e && !e.dead) { dot(e.x, e.y, '#ffffff', 7); dot(e.x - 1.2, e.y - 1.4, '#ffffff', 3); dot(e.x + 1.2, e.y - 1.4, '#ffffff', 3); dot(e.x, e.y + 0.4, '#2a2a3a', 3); for (const w of e.R.wisps) dot(w.x, w.y, '#cfe8ff', 2); } // the dormant shrine: a white horned helmet
    if (a.vil) for (const n of a.vil.npcs) if (n.show !== false) dot(n.x, n.y, '#ffb0e0', 4);
  };

  /* ====================================================================== the village */
  const npc = (o) => ({ show: true, ...o });
  P.mlPopulate = function () {
    const a = this.area, V = (a.vil = { npcs: [], tut: 0, tutDone: false, skipped: false, leisurely: false, challenge: false, consent: false, gateOpen: false, danceDone: false, kitsune: null, fish: { state: 'idle' }, puddles: [], casts: [], marks: [] });
    a.decor = []; a.enc = [];
    const D = (k, x, y, o = {}) => a.decor.push({ k, x, y, ...o });
    // street houses, stalls and paper lanterns
    for (const [x, r] of [[37.5, 0], [45.5, 1], [53.5, 3], [61, 2]]) D('house', x, 40.6, { v: (x | 0) % 3, r, w: 130, h: 64 });
    for (const [x, r] of [[25.5, 1], [41.5, 2], [49.5, 0], [57.5, 3]]) D('house', x, 53.6, { v: (x | 0) % 2, r, w: 110, h: 60 });
    for (let x = 25; x <= 62; x += 5) { D('plantern', x, 41.4, { c: x % 2 ? '#ff6a4a' : '#ffb04a' }); D('plantern', x + 2.5, 49.2, { c: x % 2 ? '#ff4a8a' : '#ff6a4a' }); }
    D('stall', 29.5, 48.6, { c: '#3a6ac8' }); D('stall', 47.5, 48.6, { c: '#c23b3b' });
    for (const [x, y] of [[66.8, 33.8], [89.6, 33.8], [66.8, 56.6], [89.6, 56.6]]) D('tourou', x, y);
    for (let k = 0; k < 40; k++) { const x = rand(2, 148), y = rand(2, 98), t = Math.floor(y) * a.W + Math.floor(x); if (a.tiles[t] === 1 && a.ft[t] !== 9 && !(x > 96 && x < 105)) D('bamboo', x, y); }
    D('torii', VIL.octa.x, 20.2, { s: 1.3 }); D('torii', 37.5, 64.6, { s: 0.8 }); D('torii', VIL.chal.gate.x, VIL.chal.gate.y + 0.6, { s: 1.2 });
    D('hall', 118.5, 39.2); D('barrelx', 76.4, 16.2);
    for (let y = 66; y <= 91; y += 3.5) for (let x = 64; x <= 93; x += 3) { const t = Math.floor(y) * a.W + Math.floor(x); if (a.tiles[t] === 2) D('rice', x, y); }
    D('scarecrow', 74.5, 78.2); D('scarecrow', 86.5, 71.2);
    D('ptree', VIL.rest.x, VIL.rest.y - 1.5); for (const dx of [-3.5, 0, 3.5]) D('grave', VIL.rest.x + dx, VIL.rest.y + 3.5);
    // the dancers wait in the middle of the arena (invulnerable until the dance begins)
    const A = VIL.arena; V.bosses = {}; [['genji', -2.6], ['kaguya', 0], ['miko', 2.6]].forEach(([id, dx]) => { const e = this.spawnEnemy(id, A.cx + dx, A.cy - 1); e.x = A.cx + dx; e.y = A.cy - 1; e.aggro = false; V.bosses[id] = e; });
    const bell = this.spawnEnemy('moonbell', VIL.chal.gate.x, VIL.chal.gate.y - 3.4); bell.x = VIL.chal.gate.x; bell.y = VIL.chal.gate.y - 3.4;
    // Village Girl Umi, the Challenge Gate copy of her, the gate itself and the fishing barrel
    V.npcs.push(npc({ id: 'umi', name: 'Umi', x: 39.5, y: 68.5, talk: (g) => g.umiTalk() }));
    V.npcs.push(npc({ id: 'umichal', sid: 'umi', name: 'Umi', x: 13, y: 57.5, talk: (g) => g.dialogOpen('Umi', 'I love the thrill of a challenge! Do you?', [['Yes', () => { V.consent = true; g.say('Umi: I hope that you\'re prepared for it… or it\'ll hurt!', '#ffd8f0'); g.say('Umi: Now give the bell above the gate a strong whack before you walk through it!', '#ffd8f0'); }], ['No', () => g.say('Umi: Aww. Maybe next time!', '#ffd8f0')]]) }));
    V.npcs.push(npc({ id: 'gate', sid: 'moonbell', name: 'Challenge Gate', x: VIL.chal.gate.x, y: VIL.chal.gate.y, prompt: 'F: Walk through the gate', invisible: true, talk: (g) => { g.p.x = VIL.spawn.x; g.p.y = VIL.spawn.y; g.burst(g.p.x, g.p.y, '#ffd34d', 20, 4); g.say(V.challenge ? 'You return to the clearing, ready for a challenge.' : 'You return to the clearing.', '#ffd34d'); } }));
    V.npcs.push(npc({ id: 'barrel', sid: 'moonbell', name: 'Barrel', x: 76.4, y: 16, prompt: 'F: Search the barrel', invisible: true, talk: (g) => g.barrelTalk() }));
    this.say('Lanterns glow over the Moonlight Village. Umi is waiting in the clearing.', '#c8b8ff');
  };
  const umi = (g) => g.area.vil.npcs.find((n) => n.id === 'umi');
  const moveUmi = (g, x, y, line) => { const u = umi(g); g.burst(u.x, u.y, '#ffb0e0', 12, 3); u.x = x; u.y = y; u.show = true; g.burst(x, y, '#ffb0e0', 12, 3); if (line) { u.bubble = { txt: line, t: g.t + 5 }; say(g, 'Umi', line); } };
  P.umiTalk = function () {
    const V = this.area.vil, u = umi(this), U = (t, o) => this.dialogOpen('Umi', t, o);
    if (V.danceDone) return this.umiAfter();
    if (V.tutDone) {
      if (V.skipped) return U('You found the hidden trial? Impressive… then you don\'t need my help. The dancers are waiting in the arena!');
      if (!V.asked) return U('You did wonderfully! Is this your first time at the festival?', [['Yes', () => { V.asked = true; const f = this.char.inv.indexOf(null); if (f >= 0) this.char.inv[f] = 'c:tofu'; else this.addBag(u.x, u.y + 1, ['c:tofu']); this.say('Umi: Then take this Tofu Delicacy! Eat it near me if you want a gentler dance (Leisurely mode).', '#ffd8f0'); this.ui(); }], ['No', () => { V.asked = true; this.say('Umi: Then show the dancers your very best!', '#ffd8f0'); }]]);
      return U(V.leisurely ? 'Enjoy the dance, and take it easy!' : 'The dancers are waiting for you in the arena. Good luck!');
    }
    if (!V.greeted) return U('Welcome to the Moonlight Village! The dancers are about to perform the Moonlight Dance for the spirits. First, let me show you how our lanterns work. Follow me up to the street!', [["Let's go", () => { V.greeted = true; moveUmi(this, VIL.tut[0] - 2, 46.5, 'Over here! Talk to me when you are ready.'); }]]);
    if (V.warm) return U('Keep the lantern lit! Stay close to it.');
    const i = V.tut; return U(['Spirits love to play during the dance. Stand next to the lantern to keep it lit while you dodge. Ready for the first warmup?', 'Nice! The next warmup is a little livelier.', 'Last one! This is close to the real thing.'][i], [['Start', () => this.startWarm(i)]]);
  };
  P.openGate = function () { const a = this.area, V = a.vil; if (V.gateOpen) return; V.gateOpen = true; for (const [x, y] of a.gateCells) { a.ft[y * a.W + x] = 1; this.setTile(x, y, 0); } this.say('The gate to the dance arena opens.', '#c8b8ff'); };

  // tutorial warmups: keep the lantern lit while spirits play
  P.startWarm = function (i) {
    const V = this.area.vil, cx = VIL.tut[i], cy = 45.5;
    V.warm = { i, v: 0, t: 0, cx, cy, S: {}, L: { x: cx, y: cy, r: 2.2, glow: 0, hold: 0, near: false } };
    this.meter = { name: ['Warmup: Gentle Spirits', 'Warmup: Playful Spirits', 'Warmup: Wild Spirits'][i], v: 0, kind: 'dan', who: 'Lantern practice' };
  };
  const warmTick = (g, V, dt) => {
    const W = V.warm, F = { e: { x: W.cx, y: W.cy }, S: W.S, cx: W.cx, cy: W.cy, H: 4.5, dmg: 20 + W.i * 6, col: '#cfe8ff', look: 'star', src: 'a playful spirit', rate: 1 };
    W.t += dt; W.L.x = W.cx + Math.sin(W.t * 0.5) * 3;
    const em = [[W.cx, 41.8], [W.cx - 6, 48.2], [W.cx + 6, 48.2]].slice(0, W.i + 1);
    em.forEach(([x, y], k) => { if (every(W.S, 'r' + k, 2.2 - W.i * 0.3, dt, 0.5 + k * 0.4)) ring(g, F, x, y, 8 + W.i * 3, 2.6, rand(0, 1), { life: 5 }); if (W.i >= 1 && every(W.S, 'a' + k, 1.6, dt, 1 + k * 0.3)) fan(g, F, x, y, aimAt(g, x, y), 3, 0.4, 5, { look: 'petal', col: '#ff9ad0' }); });
    W.v += (dt / 14) * (W.L.near ? 0.5 + W.L.glow : 0); g.meter.v = W.v; g.meter.near = W.L.near;
    if (W.v >= 1) { g.drainShots(); V.warm = null; g.meter = null; V.tut++; g.burst(W.L.x, W.L.y, '#ffd34d', 24, 5);
      if (V.tut >= 3) { V.tutDone = true; g.openGate(); moveUmi(g, VIL.streetEnd.x - 1, VIL.streetEnd.y + 1.5, 'All done! Come talk to me before you go on.'); }
      else moveUmi(g, VIL.tut[V.tut] - 2, 46.5, 'Well done! Talk to me for the next one.'); }
  };
  // the hidden Tutorial Skip: three flames fire inward at a lantern that circles clockwise
  const trialTick = (g, V, dt) => {
    const K2 = VIL.skip, p = g.p, inside = Math.hypot(p.x - K2.x, p.y - K2.y) < K2.r;
    if (!V.trial) { if (inside && !V.tutDone) { V.trial = { v: 0, t: 0, S: {}, L: { x: K2.x, y: K2.y, r: 2, glow: 0, hold: 0, near: false } }; g.meter = { name: 'Hidden Trial: Three Flames', v: 0, kind: 'dan', who: 'Tutorial skip' }; g.say('Three flames flare up around a lone lantern…', '#ffb070'); } return; }
    const T2 = V.trial; if (T2.done) { if (Math.hypot(p.x - K2.x, p.y - K2.y) < 1.2) { V.trial = null; V.tutDone = true; V.skipped = true; g.openGate(); p.x = VIL.streetEnd.x + 2; p.y = VIL.streetEnd.y; g.burst(p.x, p.y, '#9ad8ff', 24, 5); moveUmi(g, VIL.streetEnd.x - 1, VIL.streetEnd.y + 1.5, 'Whoa, where did you come from?!'); } return; }
    if (!inside) { V.trial = null; g.meter = null; g.drainShots(); return; }
    T2.t += dt; const la = T2.t * (TAU / 14); T2.L.x = K2.x + Math.cos(la) * 4.2; T2.L.y = K2.y + Math.sin(la) * 4.2;
    const F = { e: { x: K2.x, y: K2.y }, S: T2.S, cx: K2.x, cy: K2.y, H: 7, dmg: 45, col: '#ff8a4a', look: 'fire', src: 'a trial flame', rate: 1 };
    for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + (k / 3) * TAU, x = K2.x + Math.cos(a) * 6.6, y = K2.y + Math.sin(a) * 6.6;
      if (every(T2.S, 'a' + k, 0.45, dt, k * 0.15)) sh(g, F, x, y, a + Math.PI + rand(-0.5, 0.5), 5, { life: 2.6 });
      if (every(T2.S, 'f' + k, 2.4, dt, 1 + k * 0.8)) fan(g, F, x, y, a + Math.PI, 7, 1, 4, { look: 'wave', life: 3.2 });
      if (every(T2.S, 'r' + k, 3.1, dt, 2 + k)) ring(g, F, x, y, 12, 3, rand(0, 1), { look: 'star', col: '#ffd08a', life: 4 }); }
    T2.v += (dt / 22) * (T2.L.near ? 0.5 + T2.L.glow : 0); g.meter.v = T2.v; g.meter.near = T2.L.near;
    if (T2.v >= 1) { T2.done = true; g.meter = null; g.drainShots(); g.announce('The flames gutter out. A cold blue flame appears in the middle: touch it.'); }
  };
  const flamesProps = (V) => { if (!V.trial || V.trial.done) return []; const K2 = VIL.skip; return [0, 1, 2].map((k) => { const a = -Math.PI / 2 + (k / 3) * TAU; return { k: 'flame', x: K2.x + Math.cos(a) * 6.6, y: K2.y + Math.sin(a) * 6.6 }; }); };

  /* ---------------- the Moonlight Dance ---------------- */
  const inArena = (p, pad = 0) => { const A = VIL.arena; return p.x > A.x0 + 0.5 + pad && p.x < A.x1 + 0.5 - pad && p.y > A.y0 + 0.5 + pad && p.y < A.y1 + 0.5 - pad; };
  P.mlVillage = function (dt) {
    const V = this.area.vil, p = this.p;
    for (const m of V.marks) m.t -= dt; V.marks = V.marks.filter((m) => m.t > 0);
    if (V.warm) warmTick(this, V, dt);
    trialTick(this, V, dt);
    // the dancers greet you once you step into the arena
    if (V.tutDone && !V.dance && !V.danceDone && !V.intro && inArena(p, 1)) { V.intro = 0.01; }
    if (V.intro > 0) { const t0 = V.intro; V.intro += dt; const B = V.bosses, cue = (t, e, txt) => { if (t0 < t && V.intro >= t) this.taunt(e, txt); };
      cue(0.1, B.genji, DANCERS.genji.lines[0]); cue(1.6, B.kaguya, DANCERS.kaguya.lines[0]); cue(3.1, B.miko, DANCERS.miko.lines[0]); if (t0 < 4.6 && V.intro >= 4.6) for (const e of Object.values(B)) this.taunt(e, 'Witness our form! Witness our grace! Witness the beauty, of the Moonlight Dance!');
      if (V.intro >= 7.4) { V.intro = 0; this.startDance('dance'); } }
    if (V.kitsune === 'ready' && inArena(p, 1)) this.startDance('kitsune');
    if (V.dance) this.danceTick(dt);
    if (V.fish?.state === 'on' || V.casts.length || V.puddles.length) this.fishTick(dt);
  };
  P.startDance = function (mode) {
    const V = this.area.vil, A = VIL.arena, kit = mode === 'kitsune';
    if (kit) { V.kitsune = 'fight'; const e = this.spawnEnemy('kitsune', A.cx, A.cy); e.x = A.cx; e.y = A.cy; V.bosses = { kitsune: e }; this.announce('Umi\'s ears twitch… Kitsune Umi reveals herself!'); }
    else { const p = this.p; if (!inArena(p, 1)) { p.x = A.cx; p.y = A.cy + 6; } }
    const order = kit ? ['kitsune'] : shuffle(['genji', 'kaguya', 'miko']);
    const D = (V.dance = { mode, order, di: -1, list: [], pi: 0, phase: null, gap: 0, spirits: 0, acc: 0, dps: 0, used: {}, L: { x: A.cx, y: A.cy, r: 2.3, glow: 0, hold: 0, near: false }, F: null, boss: null, helpers: [], ht: 4 });
    order.forEach((id, i) => { const e = V.bosses[id]; e.aggro = true; if (!kit) { e.x = A.cx - 6 + i * 6; e.y = A.y0 - 2.5; } }); // dancers wait just outside the arena until their turn
    this.nextDancer();
  };
  P.nextDancer = function () {
    const V = this.area.vil, D = V.dance; D.di++; const id = D.order[D.di], kit = D.mode === 'kitsune', last = D.di === D.order.length - 1, sets = kit ? 3 : V.leisurely ? 1 : [1, 2, 2][D.di];
    if (D.boss) D.helpers.push(D.boss); D.boss = V.bosses[id]; D.id = id; D.list = []; for (let k = 0; k < sets; k++) D.list.push('dmg', 'dan'); if (last) D.list.push('lw'); D.pi = 0;
    D.gap = 2.2; this.announce(`${ENEMIES[id].name} takes the stage!`);
  };
  P.beginPhase = function () {
    const V = this.area.vil, D = V.dance, kind = D.list[D.pi], dd = DANCERS[D.id], A = VIL.arena, U = (D.used[D.id] ||= { dmg: new Set(), sec: new Set(), dan: new Set() });
    const pickNew = (arr, used) => { const free = arr.map((_, i) => i).filter((i) => !used.has(i)); const i = pick(free.length ? free : arr.map((_, j) => j)); used.add(i); return arr[i]; };
    const atk = kind === 'lw' ? dd.lw : kind === 'dmg' ? pickNew(dd.dmg, U.dmg) : pickNew(dd.dan, U.dan), sec = kind === 'dmg' && dd.sec.length ? pickNew(dd.sec, U.sec) : null;
    D.phase = { kind, atk, sec, t: 0, v: 0, base: kind === 'dmg' ? 32 : kind === 'dan' ? 48 : 70 };
    const v = Math.floor(rand(0, atk.vars || 1)); // the same named attack comes in several layouts (mirrored spins, turned walls, moved safe lanes)
    D.F = { e: D.boss, S: {}, cx: A.cx, cy: A.cy, H: A.H, t: 0, stage: 0, dmg: 55, col: dd.col, look: dd.look, src: D.boss.def.name, rate: 1 + D.di * 0.08, props: [], mul: 1, v, dir: Math.random() < 0.5 ? 1 : -1 };
    for (const h of D.helpers) { h.hx = { t: rand(2, 4) }; } // supporting dancers start each phase off stage
    D.L.glow = 0; D.L.hold = 0; D.acc = 0; D.dps = 0;
    this.meter = { name: atk.name, v: 0, kind, who: D.boss.def.name, spirits: D.spirits };
    if (kind === 'dmg') this.text(D.boss.x, D.boss.y - 1.6, 'Armor Broken', '#ffd34d');
    this.banner = { txt: `${kind === 'dmg' ? 'Damage' : kind === 'dan' ? 'Danmaku' : 'Last Word'}: ${atk.name}${sec ? ` + ${sec.name}` : ''}`, t: this.t };
  };
  const LANTERN_PATH = {
    center: () => ({ x: 0, y: 0 }), cw: (t) => ({ x: Math.cos(t * 0.35) * 6, y: Math.sin(t * 0.35) * 6 }), inner: (t) => ({ x: Math.cos(t * 0.45) * 3, y: Math.sin(t * 0.45) * 3 }),
    edge: (t) => ({ x: Math.cos(t * 0.25) * 9, y: Math.sin(t * 0.25) * 9 }), top: (t) => ({ x: Math.sin(t * 0.3) * 8, y: -7 }), sway: (t) => ({ x: Math.sin(t * 0.3) * 7.5, y: Math.sin(t * 0.6) * 1.2 }),
    ccwslow: (t, D, dt) => { D.la = (D.la || 0) - (D.F.playing ? 0.08 : 0.32) * dt; return { x: Math.cos(D.la) * 6, y: Math.sin(D.la) * 6 }; },
  };
  P.danceTick = function (dt) {
    const V = this.area.vil, D = V.dance, p = this.p, st = p.st, A = VIL.arena;
    // the Ethereal Fog punishes anyone who tries to leave
    if (!inArena(p)) { D.fogT = (D.fogT || 0) - dt; if (D.fogT <= 0) { D.fogT = 0.5; this.hitPlayer(150, 'the Ethereal Fog', true); this.applyStatus('sick', 2); this.applyStatus('quiet', 2); } }
    if (V.challenge && D.mode !== 'kitsune') st.petstasis = Math.max(st.petstasis, 0.3);
    if (V.leisurely && D.mode !== 'kitsune') st.healing = Math.max(st.healing, 0.3);
    if (V.leisurely && D.mode !== 'kitsune' && !this.mlHp) { this.mlHp = 150; this._sc = null; }
    if (D.gap > 0) { D.gap -= dt; go2(D.boss, A.cx, A.cy - 2, 6, dt); if (D.gap <= 0) this.beginPhase(); return; }
    const ph = D.phase, F = D.F; ph.t += dt; F.t = ph.t; F.props = []; F.seal = null; F.corners = 0; F.playing = false; F.stage = ph.kind === 'lw' ? Math.min(3, Math.floor(ph.v * 4)) : 0;
    ph.atk.fn(this, F, dt); if (ph.sec) ph.sec.fn(this, F, dt); if (ph.atk.prop) F.props.push({ k: ph.atk.prop, x: A.cx, y: A.cy });
    // dancers who already performed cross the arena during Damage phases to help
    // dancers who already performed support Damage phases with their own passes (Genji and Miko cross the arena, Kaguya spins
    // around its rim); one at a time, each on their own timer, never interrupting the main attack
    const park = (h) => { h.x = A.cx + (D.helpers.indexOf(h) ? 4 : -4); h.y = A.y0 - 2.5; };
    if (ph.kind === 'dmg') for (const h of D.helpers) { const H = (h.hx ||= { t: rand(2, 4) }), id = h.def.id, SP = SUPPORT[id];
      if (!H.run) { park(h); H.t -= dt; if (H.t <= 0 && !D.helpers.some((o) => o !== h && o.hx?.run)) { H.F = { ...F, e: h, S: {}, col: DANCERS[id].col, look: DANCERS[id].look, src: h.def.name, dmg: 45 }; H.run = SP.start(this, H.F, h); } }
      else if (SP.tick(this, H.F, h, H.run, dt)) { H.run = null; H.t = rand(3.5, 6); park(h); } }
    else for (const h of D.helpers) { h.hx = null; park(h); }
    // sealed regions hurt
    if (F.seal && p.x > F.seal.x0 && p.x < F.seal.x1 && p.y > F.seal.y0 && p.y < F.seal.y1 && every(D, 'sealT', 0.4, dt, 0)) this.hitPlayer(45, F.src);
    if (F.corners > 0) { const c = F.corners; if ((Math.abs(p.x - A.cx) > A.H - c) && (Math.abs(p.y - A.cy) > A.H - c) && every(D, 'cornT', 0.4, dt, 0)) this.hitPlayer(45, F.src); }
    // the lantern and auras
    if (ph.kind !== 'dmg') { const lp = (LANTERN_PATH[ph.atk.lantern] || LANTERN_PATH.center)(ph.t, D, dt); D.L.x = A.cx + lp.x; D.L.y = A.cy + lp.y; const aura = ph.kind === 'lw' || D.mode === 'kitsune' ? ['quiet', 'incombat', 'petstasis', 'sick', 'drought'] : DANCERS[D.id].aura; for (const k of aura) st[k] = Math.max(st[k], 0.3); }
    // the meter: passive progress, sped up by damage (Damage) or by keeping the lantern lit (Danmaku, Last Word)
    if (ph.kind === 'dmg') { D.dps += (D.acc / Math.max(dt, 1e-3) - D.dps) * Math.min(1, dt / 1.5); D.acc = 0; ph.v += (dt / ph.base) * (1 + D.dps / 350); }
    else ph.v += (dt / ph.base) * (D.L.near ? 1 + 2 * D.L.glow : 1);
    this.meter.v = Math.min(1, ph.v); this.meter.stage = F.stage; this.meter.near = D.L.near; this.meter.dps = ph.kind === 'dmg' ? Math.round(D.dps) : null;
    if (ph.v >= 1) this.endPhase();
  };
  const go2 = (e, x, y, s, dt) => { const dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy); if (d > 0.05) { const m = Math.min(d, s * dt); e.x += (dx / d) * m; e.y += (dy / d) * m; } };
  P.endPhase = function () {
    const V = this.area.vil, D = V.dance, ph = D.phase, p = this.p, ratio = ph.base / Math.max(1, ph.t), pairs = Math.max(0, Math.min(4, Math.round((ratio - 1) * 2)));
    D.spirits += pairs * 2; this.drainShots();
    for (let k = 0; k < pairs * 2; k++) this.addFx(D.boss.x, D.boss.y, Math.cos((k / (pairs * 2)) * TAU) * 3, Math.sin((k / (pairs * 2)) * TAU) * 3 - 1, 1.1, '#cfe8ff', 6);
    this.text(D.boss.x, D.boss.y - 1.8, pairs ? `+${pairs * 2} spirits` : 'no spirits', '#cfe8ff');
    if (ph.kind !== 'dmg') { p.st.healing = Math.max(p.st.healing, 3); p.st.energized = Math.max(p.st.energized, 3); for (const k of ['quiet', 'incombat', 'petstasis', 'sick', 'drought']) p.st[k] = 0; }
    D.pi++; D.phase = null; D.gap = 2.4;
    if (D.pi >= D.list.length) { if (D.di < D.order.length - 1) { this.nextDancer(); D.gap = 2.8; } else this.finishDance(); }
    this.meter = this.meter && { ...this.meter, v: 1, spirits: D.spirits };
  };
  const TIERS = { normal: [78, 58, 40, 2], short: [48, 36, 24, 2] };
  P.finishDance = function () {
    const V = this.area.vil, D = V.dance, A = VIL.arena, kit = D.mode === 'kitsune', th = kit || V.leisurely ? TIERS.short : TIERS.normal;
    const tier = D.spirits === 0 ? 3 : D.spirits >= th[0] ? 4 : D.spirits >= th[1] ? 3 : D.spirits >= th[2] ? 2 : 1;
    D.over = true; V.dance = null; this.meter = null; this.drainShots(); for (const k of ['quiet', 'incombat', 'petstasis', 'sick', 'drought']) this.p.st[k] = 0; if (this.mlHp) { this.mlHp = 0; this._sc = null; }
    for (const e of Object.values(V.bosses)) e.dead = true;
    const leis = V.leisurely && !kit, n = Math.max(1, [0, 2, 3, 4, 5][tier] - (leis ? 1 : 0)), uch = [0, 0.15, 0.3, 0.5, 0.75][tier] * (leis ? 0.5 : 1), src = kit ? 'kitsune' : 'village';
    const loot = []; for (let k = 0; k < n; k++) loot.push(enchant(Math.random() < 0.6 ? rollKind('weapon', 6) : rollKind('ring', 5), 6, tier * 0.3));
    if (Math.random() < uch) loot.push(rollUnique(src, 6)); if (tier === 4 && Math.random() < 0.3) loot.push(rollUnique(src, 6));
    this.addBag(A.cx - 1, A.cy + 1, loot, true);
    if (V.challenge && !kit) { const ex = [enchant(rollKind('weapon', 6)), enchant(rollKind('ring', 5))]; if (Math.random() < 0.35) ex.push(rollUnique('village', 6)); this.addBag(A.cx + 1, A.cy + 1, ex, true); }
    const xp = kit ? 6000 : 9000; this.char.totalXp = (this.char.totalXp || 0) + xp; this.addGold(kit ? 900 : 1500);
    this.announce(`${kit ? 'Kitsune Umi bows' : 'The Moonlight Dance is complete'}! ${D.spirits} spirits gathered: loot tier ${tier}.`);
    this.portals.push({ x: A.cx, y: A.cy - 3, kind: 'nexus', t: 9999 });
    if (kit) { V.kitsune = 'done'; this.revealPath(); return; }
    V.danceDone = true; this.dungeonDone(); this.questEvent?.('boss'); this.questEvent?.('dungeon', 'village');
    // the dancers rest by the gate on the street; Umi goes to the shrine (Kitsune chance), the fishing dock or the rice field
    const o = VIL.octa; for (const [id, dx] of [['genji', -2.5], ['kaguya', 0], ['miko', 2.5]]) V.npcs.push(npc({ id: 'rest' + id, sid: id, name: ENEMIES[id].name, x: o.x + dx, y: o.y + 1, talk: (g, n) => { n.bubble = { txt: pick(DANCERS[id].rest), t: g.t + 4 }; say(g, n.name, n.bubble.txt); } }));
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; this.area.decor.push({ k: 'plantern', x: o.x + Math.cos(a) * 4.4, y: o.y + Math.sin(a) * 4.4, c: '#9ad8ff' }); }
    const kitChance = leis ? 0 : D.spirits === 0 ? 1 : [0, 0.25, 0.5, 0.75, 1][tier];
    if (Math.random() < kitChance) { V.umiAt = 'shrine'; moveUmi(this, VIL.shrine.x, VIL.shrine.y + 3); }
    else if (!leis || Math.random() < [0, 0.25, 0.45, 0.7, 0.9][tier]) { V.umiAt = 'dock'; moveUmi(this, VIL.dock.x + 2.5, VIL.dock.y); }
    else { V.umiAt = 'rice'; moveUmi(this, VIL.rice.umi.x, VIL.rice.umi.y); }
    this.say('Rumour has it Umi is somewhere in the village…', '#ffd8f0');
  };
  P.revealPath = function () {
    const a = this.area, V = a.vil; for (const [x, y] of a.secret) { a.ft[y * a.W + x] = 1; this.setTile(x, y, 0); }
    V.npcs.push(npc({ id: 'sleepy', sid: 'kitsune', name: 'Kitsune Umi', x: VIL.rest.x + 2, y: VIL.rest.y + 0.5, sleep: true, talk: (g, n) => { n.bubble = { txt: 'Zzz… mm… the festival… was fun…', t: g.t + 4 }; } }));
    this.announce('A stone path rises from the water in the far corner of the village…');
  };
  P.umiAfter = function () {
    const V = this.area.vil, U = (t, o) => this.dialogOpen('Umi', t, o);
    if (V.umiAt === 'shrine') { if (V.kitsune) return U('…'); const Q = [['I was wondering, what kind of foods do you like to eat?', ['mushroom']], ['Did you have a favorite dancer?', ['carosburg']], ['What folktales do you know about?', ['happy prince']]], q = pick(Q); V.question = { txt: q[0], ans: q[1], at: this.t }; return U(`${q[0]} (Type your answer in chat.)`); }
    if (V.umiAt === 'dock') return this.fishTalk();
    return U(pick(['The rice grows best under the moonlight, you know.', 'Did you enjoy the dance? I always get goosebumps!', 'Thank you for coming to our little festival.']));
  };

  /* ---------------- fishing ---------------- */
  const rodOf = (g) => item(g.char.eq[3])?.fishing || 0;
  P.fishTalk = function () {
    const V = this.area.vil, F = V.fish, U = (t, o) => this.dialogOpen('Umi', t, o);
    if (F.state === 'idle') { F.state = 'ready'; return U("Oh, you found me! Want to try fishing? There's a Basic Fishing Rod in the barrel next to me. Equip it (it goes in your ring slot), then type 'ready' in chat when you are!"); }
    if (F.state === 'ready') return U(rodOf(this) ? "Type 'ready' in chat to begin! Shoot to cast. Aim for the rippling puddles." : 'Grab the rod from the barrel and equip it first!');
    if (F.state === 'on') return U('Keep going! Aim for the ripples!');
    return U('Thank you for the fish! Come back any time.');
  };
  P.barrelTalk = function () {
    const V = this.area.vil; if (V.umiAt !== 'dock' || V.fish.state === 'idle') { this.say('An old barrel that smells of fish.', '#c8b8ff'); return; }
    if (V.rodGiven) { this.say('The barrel is empty now.', '#c8b8ff'); return; }
    V.rodGiven = true; const f = this.char.inv.indexOf(null); if (f >= 0) this.char.inv[f] = 'u:basicrod'; else this.addBag(this.p.x, this.p.y, ['u:basicrod'], true); this.say('You take a Basic Fishing Rod from the barrel.', '#ffd34d'); this.persist();
  };
  P.fishStart = function () {
    const V = this.area.vil, F = V.fish, u = umi(this);
    if (Math.hypot(u.x - this.p.x, u.y - this.p.y) > 12) { this.say('Umi: Come closer to the dock first!', '#ffd8f0'); return; }
    if (!rodOf(this)) { this.say('Umi: Equip a fishing rod first!', '#ffd8f0'); return; }
    Object.assign(F, { state: 'on', t: 60, pts: 0, cd: 0, assistAt: rand(30, 45) }); this.meter = { name: 'Fishing!', v: 0, kind: 'fish', who: 'Umi' }; this.say('Umi: Here we go! You have one minute.', '#ffd8f0');
  };
  const FISH = ['Moon Carp', 'Lantern Koi', 'Silver Smelt', 'Festival Eel', 'Night Ayu', 'Star Goby'];
  P.mlFire = function () {
    const V = this.area.vil, F = V?.fish, lvl = rodOf(this); if (!lvl) return false; if (!F || F.state !== 'on') return true; // a rod casts lines, not bullets
    if (F.cd > 0) return true; F.cd = 1.3 / (0.7 + 0.3 * lvl); const p = this.p, a = this.aimAngle();
    V.casts.push({ x0: p.x, y0: p.y, x1: p.x + Math.cos(a) * 4, y1: p.y + Math.sin(a) * 4, t: 0, dur: 0.7 / (0.6 + 0.2 * lvl), lvl }); this.burst(p.x, p.y, '#ffffff', 6, 2); return true;
  };
  P.fishTick = function (dt) {
    const V = this.area.vil, F = V.fish, pond = VIL.pond, dock = VIL.dock;
    for (const q of V.puddles) { q.t -= dt; q.age += dt; } V.puddles = V.puddles.filter((q) => q.t > 0);
    if (F.state === 'on') {
      F.t -= dt; F.cd -= dt; while (V.puddles.length < 4) V.puddles.push({ x: rand(dock.x - 7, dock.x + 7), y: rand(pond.y1 - 5.5, pond.y1 - 0.5), t: rand(4, 7), age: 0 });
      if (60 - F.t > F.assistAt && F.pts < 20) F.assist = true; if (F.assist) { if (F.pts < 25) F.pts += 1.2 * dt; else F.assist = false; }
      this.meter.v = Math.min(1, F.pts / 100); this.meter.name = `Fishing! ${Math.ceil(Math.max(0, F.t))}s${F.assist ? ' (Umi is helping)' : ''}`;
      if (F.t <= 0) this.fishEnd();
    }
    for (const c of V.casts) { c.t += dt; if (c.t < c.dur) continue; c.done = true;
      const hit = V.puddles.find((q) => Math.hypot(q.x - c.x1, q.y - c.y1) < 1.1), wet = this.tileAt(c.x1, c.y1) === 2;
      if (hit && Math.random() < 0.35 + 0.15 * c.lvl) { const pts = rand(4, 9) * (1 + 0.1 * c.lvl); F.pts = (F.pts || 0) + pts; hit.t = 0; V.marks.push({ x: c.x1, y: c.y1, t: 1.4, txt: `${pick(FISH)}! +${Math.round(pts)}%`, ok: true }); this.burst(c.x1, c.y1, '#cfe8ff', 14, 3); }
      else if (hit) V.marks.push({ x: c.x1, y: c.y1, t: 1, txt: 'splash', splash: true });
      else V.marks.push({ x: c.x1, y: c.y1, t: 1, txt: wet ? 'X' : 'X' }); }
    V.casts = V.casts.filter((c) => !c.done);
    if (F.state !== 'on') V.puddles = [];
  };
  P.fishEnd = function () {
    const V = this.area.vil, F = V.fish, u = umi(this), pct = Math.min(100, F.pts || 0), grade = pct >= 95 ? 7 : pct >= 70 ? 6 : pct >= 50 ? 5 : pct >= 35 ? 4 : pct >= 25 ? 3 : pct >= 15 ? 2 : 1;
    F.state = 'done'; this.meter = null;
    const lines = ['You barely caught anything… Maybe it was just your unlucky day.', 'I made a few small snacks with the fish you caught. Enjoy!', 'You did pretty well! I hope you enjoy the meal.', 'Wow, what a bountiful catch! You have great potential.', "I'm extremely impressed by your effort! I hope you enjoy my cooking!", 'You caught enough fish for a feast! Spectacular job!', "I haven't seen such remarkable fishing skills in a long time. You truly are a master!"];
    u.bubble = { txt: lines[grade - 1], t: this.t + 6 }; say(this, 'Umi', `${lines[grade - 1]} (${Math.round(pct)}%)`);
    const out = [], pots = [1, 2, 2, 3, 3, 4, 4][grade - 1]; for (let k = 0; k < pots; k++) out.push(`p:${pick(STATS)}`);
    const R = (c) => Math.random() < c;
    const ir = [0, 0.15, 0.3, 0.45, 0.5, 0.6, 0.7][grade - 1], er = [0, 0, 0, 0.15, 0.3, 0.45, 0.6][grade - 1], mr = [0, 0, 0, 0, 0.1, 0.2, 0.35][grade - 1], ar = [0, 0, 0.2, 0.3, 0.4, 0.5, 0.6][grade - 1];
    if (R(ir)) out.push('u:introd'); if (R(er)) out.push('u:exprod'); if (R(mr)) out.push('u:masterrod'); if (R(ar)) out.push(`u:${pick(['wakibiki', 'happi', 'kimono'])}`); if (grade === 7) out.push('u:fishaward');
    this.addBag(u.x, u.y + 1.2, out, true);
  };
}
