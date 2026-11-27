// Boss stages: every guardian of the three shrine halls gets its own floor, painted from the shape of its danmaku
// (a mandala for the thousand-petal wheel, laser lanes for the siege engine, a star chart for the astronomer...).
// The floor is painted once into a half-resolution canvas (two kept at most), cross-fades when the guardian changes,
// and carries a light animated layer. Everything stays dark and low-contrast so bullets remain easy to read.
const TAU = Math.PI * 2;
const RES = 24; // pixels per tile in the cached canvas (drawn at 2x)
const cache = new Map();
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const ring = (x, cx, cy, r, col, w) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke(); };
const disc = (x, cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); };
const line = (x, a, b, c, d, col, w) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); };
const grad = (x, W, H, c0, c1) => { const g = x.createRadialGradient(W / 2, H / 2, 0.5, W / 2, H / 2, Math.hypot(W, H) / 2); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; x.fillRect(0, 0, W, H); };
const tiles = (x, W, H, s, c1, c2) => { for (let j = 0; j < H / s; j++) for (let i = 0; i < W / s; i++) { x.fillStyle = (i + j) % 2 ? c1 : c2; x.fillRect(i * s, j * s, s, s); } };
const petal = (x, cx, cy, a, len, wid, col) => { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = col; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(len * 0.5, -wid, len, 0); x.quadraticCurveTo(len * 0.5, wid, 0, 0); x.fill(); x.restore(); };
const star = (x, cx, cy, r, col, n = 5) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU - Math.PI / 2, rr = i % 2 ? r * 0.42 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.fill(); };
const gear = (x, cx, cy, r, col, teeth = 10) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i < teeth * 2; i++) { const a0 = (i / (teeth * 2)) * TAU, rr = i % 2 ? r : r * 1.18; x.arc(cx, cy, rr, a0, a0 + TAU / (teeth * 2)); } x.fill(); };

/** Painters: (ctx, W, H) in tile units. Each returns nothing; anim(ctx, W, H, T) is optional. */
export const STAGES = {
  /* ---- Hall of Answered Prayers ---- */
  lanternwarden: { // lantern rings: the warden's rings of lantern fire, set into warm planks
    paint(x, W, H) { grad(x, W, H, '#3a2a22', '#1a1210'); for (let y = 0; y < H; y += 1) line(x, 0, y, W, y, 'rgba(0,0,0,.25)', 0.04);
      for (const [cx, cy, r, n] of [[W / 2, H * 0.38, 4.2, 12], [W / 2, H * 0.38, 6.6, 18]]) { ring(x, cx, cy, r, 'rgba(255,170,80,.12)', 0.08); for (let k = 0; k < n; k++) { const a = (k / n) * TAU; x.fillStyle = 'rgba(255,140,60,.1)'; x.fillRect(cx + Math.cos(a) * r - 0.2, cy + Math.sin(a) * r - 0.3, 0.4, 0.6); } } },
    anim(x, W, H, T) { for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU + T * 0.2, f = 0.1 + 0.08 * Math.sin(T * 3 + k); disc(x, W / 2 + Math.cos(a) * 4.2, H * 0.38 + Math.sin(a) * 4.2, 0.6, `rgba(255,170,80,${f * 0.5})`); } } },
  chimetree: { // five brass voices: sound rings spreading from five chimes
    paint(x, W, H) { grad(x, W, H, '#33301c', '#14120a'); const pts = [0.15, 0.32, 0.5, 0.68, 0.85].map((f) => [W * f, H * 0.2]);
      for (const [cx, cy] of pts) for (let r = 1; r < 9; r += 1.4) ring(x, cx, cy, r, `rgba(255,216,74,${0.12 - r * 0.011})`, 0.06); for (const [cx, cy] of pts) { disc(x, cx, cy, 0.55, 'rgba(216,160,60,.3)'); line(x, cx, 0, cx, cy, 'rgba(216,160,60,.2)', 0.06); } },
    anim(x, W, H, T) { for (const f of [0.15, 0.32, 0.5, 0.68, 0.85]) { const r = ((T * 2 + f * 7) % 8) + 0.6; ring(x, W * f, H * 0.2, r, `rgba(255,224,120,${0.14 * (1 - r / 9)})`, 0.08); } } },
  kiteimp: { // twister on a string: a spiral wind field with kite strings
    paint(x, W, H) { grad(x, W, H, '#1e2a36', '#0c1218'); for (let arm = 0; arm < 4; arm++) { x.strokeStyle = 'rgba(160,220,255,.1)'; x.lineWidth = 0.12; x.beginPath(); for (let t = 0; t < 14; t += 0.1) { const a = t * 0.9 + (arm * TAU) / 4, r = t * 0.75; x.lineTo(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r); } x.stroke(); }
      const R = rng(7); for (let k = 0; k < 9; k++) { const sx = R() * W, sy = R() * H * 0.4; x.strokeStyle = 'rgba(255,255,255,.06)'; x.lineWidth = 0.04; x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(sx + 2, sy + 4, sx - 1, H); x.stroke(); } },
    anim(x, W, H, T) { x.save(); x.translate(W / 2, H / 2); x.rotate(T * 0.6); for (let k = 0; k < 3; k++) { x.rotate(TAU / 3); x.strokeStyle = 'rgba(160,220,255,.07)'; x.lineWidth = 0.4; x.beginPath(); x.arc(0, 0, 3 + k * 2, 0, 1.6); x.stroke(); } x.restore(); } },
  giltcrane: { // wings over the last rite: gold-leaf feather fans unfolding from the top
    paint(x, W, H) { grad(x, W, H, '#2e2414', '#120e08'); for (const s of [-1, 1]) for (let k = 0; k < 11; k++) { const a = Math.PI / 2 + s * (0.25 + k * 0.12); petal(x, W / 2, 1.5, a, 9 - k * 0.3, 0.5, `rgba(240,200,110,${0.07 + (k % 2) * 0.04})`); }
      for (let k = 0; k < 28; k++) { const R = rng(k + 3); disc(x, R() * W, R() * H, 0.05 + R() * 0.07, 'rgba(255,220,140,.2)'); } },
    anim(x, W, H, T) { for (let k = 0; k < 6; k++) { const y = ((T * 0.8 + k * 3.1) % (H + 2)) - 1, xx = (k * 3.7 + Math.sin(T + k) * 1.2) % W; petal(x, xx, y, T + k, 0.5, 0.16, 'rgba(255,230,160,.18)'); } } },
  stormhound: { // thunder at a gallop: wet slate with forked lightning scars
    paint(x, W, H) { grad(x, W, H, '#1a1e2c', '#0a0c14'); tiles(x, W, H, 2, 'rgba(255,255,255,.02)', 'rgba(0,0,0,.08)'); const R = rng(41);
      for (let b = 0; b < 5; b++) { let px = R() * W, py = 0; x.strokeStyle = 'rgba(160,180,255,.14)'; x.lineWidth = 0.08; x.beginPath(); x.moveTo(px, py); while (py < H) { px += (R() - 0.5) * 2; py += 0.6 + R() * 0.9; x.lineTo(px, py); } x.stroke(); } },
    anim(x, W, H, T) { const f = Math.max(0, Math.sin(T * 0.9) ** 40); if (f > 0.02) { x.fillStyle = `rgba(180,200,255,${f * 0.08})`; x.fillRect(0, 0, W, H); } } },
  lotuswheel: { // a thousand-petal mandala filling the floor
    paint(x, W, H) { grad(x, W, H, '#2a1a2e', '#100a12'); const cx = W / 2, cy = H / 2;
      for (const [n, len, wid, col] of [[8, 8, 1.4, 'rgba(255,140,200,.07)'], [16, 6, 0.8, 'rgba(255,170,210,.08)'], [24, 4, 0.5, 'rgba(255,200,230,.09)'], [12, 2.4, 0.5, 'rgba(255,220,240,.12)']]) for (let k = 0; k < n; k++) petal(x, cx, cy, (k / n) * TAU + n, len, wid, col);
      for (const r of [2.6, 4.4, 6.4, 8.4]) ring(x, cx, cy, r, 'rgba(255,200,230,.08)', 0.05); disc(x, cx, cy, 0.8, 'rgba(255,220,240,.14)'); },
    anim(x, W, H, T) { x.save(); x.translate(W / 2, H / 2); x.rotate(T * 0.15); for (let k = 0; k < 8; k++) petal(x, 0, 0, (k / 8) * TAU, 7.5, 0.35, 'rgba(255,190,225,.05)'); x.restore(); } },
  komainu: { // the guardian that does not sleep: temple flagstones with paw prints and a guarded centre
    paint(x, W, H) { grad(x, W, H, '#2a2c30', '#101114'); tiles(x, W, H, 2, 'rgba(255,255,255,.03)', 'rgba(0,0,0,.1)'); for (let y = 0; y < H; y += 2) line(x, 0, y, W, y, 'rgba(0,0,0,.3)', 0.05); for (let xx = 0; xx < W; xx += 2) line(x, xx, 0, xx, H, 'rgba(0,0,0,.3)', 0.05);
      for (const [px, py] of [[4, 4], [5.2, 6], [6.4, 8], [W - 4, 4], [W - 5.2, 6], [W - 6.4, 8]]) { disc(x, px, py, 0.35, 'rgba(200,170,120,.12)'); for (let k = 0; k < 4; k++) disc(x, px - 0.36 + k * 0.24, py - 0.42, 0.11, 'rgba(200,170,120,.12)'); }
      ring(x, W / 2, H * 0.4, 3, 'rgba(200,170,120,.1)', 0.15); ring(x, W / 2, H * 0.4, 3.6, 'rgba(200,170,120,.06)', 0.05); } },
  /* ---- Hall of the Waning Moon ---- */
  brasscrawler: { // the siege engine's yard: riveted plates and the two laser lanes, with the safe lane between
    paint(x, W, H) { grad(x, W, H, '#2a2620', '#100e0a'); for (let y = 0; y < H; y += 3) for (let xx = 0; xx < W; xx += 3) { x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 0.06; x.strokeRect(xx, y, 3, 3); for (const [a, b] of [[0.3, 0.3], [2.7, 0.3], [0.3, 2.7], [2.7, 2.7]]) disc(x, xx + a, y + b, 0.08, 'rgba(200,160,80,.2)'); }
      for (const lx of [W * 0.3, W * 0.7]) { x.fillStyle = 'rgba(255,120,60,.05)'; x.fillRect(lx - 0.8, 0, 1.6, H); line(x, lx - 0.8, 0, lx - 0.8, H, 'rgba(255,140,70,.12)', 0.05); line(x, lx + 0.8, 0, lx + 0.8, H, 'rgba(255,140,70,.12)', 0.05); }
      for (let y = 1; y < H; y += 2) { line(x, W / 2 - 0.4, y, W / 2, y + 0.5, 'rgba(255,220,120,.08)', 0.08); line(x, W / 2 + 0.4, y, W / 2, y + 0.5, 'rgba(255,220,120,.08)', 0.08); } } },
  hollowarmor: { // the blade without a bearer: cold steel tiles scored by crescent slashes and V and diamond inlays
    paint(x, W, H) { grad(x, W, H, '#22262e', '#0c0e12'); tiles(x, W, H, 2, 'rgba(180,200,230,.03)', 'rgba(0,0,0,.08)');
      for (const [cx, cy, r, a] of [[W * 0.3, H * 0.3, 3, 0.6], [W * 0.7, H * 0.35, 3.4, 2.4], [W * 0.5, H * 0.65, 4, 4]]) { x.strokeStyle = 'rgba(232,240,255,.1)'; x.lineWidth = 0.18; x.beginPath(); x.arc(cx, cy, r, a, a + 2.2); x.stroke(); }
      x.strokeStyle = 'rgba(140,216,255,.08)'; x.lineWidth = 0.08; x.beginPath(); x.moveTo(W / 2 - 4, 2); x.lineTo(W / 2, 6); x.lineTo(W / 2 + 4, 2); x.moveTo(W / 2, H * 0.5); x.lineTo(W / 2 + 2.4, H * 0.5 + 2.4); x.lineTo(W / 2, H * 0.5 + 4.8); x.lineTo(W / 2 - 2.4, H * 0.5 + 2.4); x.closePath(); x.stroke(); } },
  votivecourt: { // prayers written in wood: plank floor with the five plaque emblems
    paint(x, W, H) { grad(x, W, H, '#3a2a1c', '#140e08'); for (let y = 0; y < H; y += 0.8) line(x, 0, y, W, y, 'rgba(0,0,0,.22)', 0.04); const R = rng(9); for (let y = 0; y < H; y += 0.8) line(x, R() * W, y, R() * W, y + 0.8, 'rgba(0,0,0,.2)', 0.04);
      const C = ['rgba(255,138,74,.16)', 'rgba(106,184,255,.16)', 'rgba(123,220,106,.16)', 'rgba(255,90,106,.16)', 'rgba(216,200,255,.16)'];
      for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU - Math.PI / 2, cx = W / 2 + Math.cos(a) * 5.5, cy = H * 0.45 + Math.sin(a) * 4.5; x.fillStyle = C[k]; x.fillRect(cx - 0.9, cy - 0.6, 1.8, 1.2); x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 0.05; x.strokeRect(cx - 0.9, cy - 0.6, 1.8, 1.2); line(x, W / 2, H * 0.45, cx, cy, 'rgba(255,230,180,.05)', 0.05); }
      star(x, W / 2, H * 0.45, 1.2, 'rgba(255,230,180,.07)', 5); } },
  astronomer: { // keeper of the brass heavens: a star chart with four orbit rings
    paint(x, W, H) { grad(x, W, H, '#141a30', '#06080e'); const R = rng(77); for (let k = 0; k < 90; k++) disc(x, R() * W, R() * H, 0.03 + R() * 0.05, `rgba(255,255,240,${0.1 + R() * 0.25})`);
      for (const r of [2, 3.4, 4.8, 6.2]) ring(x, W / 2, H * 0.38, r, 'rgba(216,176,96,.12)', 0.05); for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU; line(x, W / 2 + Math.cos(a) * 6.2, H * 0.38 + Math.sin(a) * 6.2, W / 2 + Math.cos(a) * 6.7, H * 0.38 + Math.sin(a) * 6.7, 'rgba(216,176,96,.16)', 0.05); }
      x.strokeStyle = 'rgba(160,190,255,.07)'; x.lineWidth = 0.04; x.beginPath(); for (let k = 0; k < 6; k++) x.lineTo(R() * W, R() * H); x.stroke(); },
    anim(x, W, H, T) { const C = ['rgba(255,138,90,.25)', 'rgba(106,184,255,.25)', 'rgba(255,216,74,.25)', 'rgba(176,122,255,.25)']; [2, 3.4, 4.8, 6.2].forEach((r, k) => { const a = T * (0.5 - k * 0.09) + k * 1.7; disc(x, W / 2 + Math.cos(a) * r, H * 0.38 + Math.sin(a) * r, 0.22, C[k]); }); } },
  eclipsemirror: { // the face that swallows the moon: an eclipse corona and the rotating formations it leaves behind
    paint(x, W, H) { grad(x, W, H, '#1a1420', '#060408'); const cx = W / 2, cy = H * 0.36;
      for (let k = 0; k < 48; k++) { const a = (k / 48) * TAU, l = 3.4 + (k % 3) * 0.9; line(x, cx + Math.cos(a) * 2.2, cy + Math.sin(a) * 2.2, cx + Math.cos(a) * l, cy + Math.sin(a) * l, 'rgba(255,232,176,.1)', 0.06); }
      disc(x, cx, cy, 2.2, 'rgba(0,0,0,.6)'); ring(x, cx, cy, 2.2, 'rgba(255,232,176,.25)', 0.08);
      for (const [fx, fy] of [[0.2, 0.7], [0.8, 0.7], [0.5, 0.85]]) for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; disc(x, W * fx + Math.cos(a) * 1.3, H * fy + Math.sin(a) * 1.3, 0.12, 'rgba(200,144,58,.14)'); } },
    anim(x, W, H, T) { x.save(); x.translate(W / 2, H * 0.36); x.rotate(T * 0.1); for (let k = 0; k < 16; k++) { x.rotate(TAU / 16); x.fillStyle = 'rgba(255,232,176,.05)'; x.fillRect(2.3, -0.05, 1.6 + Math.sin(T * 2 + k) * 0.5, 0.1); } x.restore(); } },
  skyleviathan: { // the airship that ate the clouds: the floor drops away to sky
    paint(x, W, H) { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#101a30'); g.addColorStop(1, '#1a2640'); x.fillStyle = g; x.fillRect(0, 0, W, H); const R = rng(5);
      for (let k = 0; k < 16; k++) { const cx = R() * W, cy = R() * H; for (let j = 0; j < 5; j++) disc(x, cx + (j - 2) * 0.7, cy + Math.sin(j) * 0.2, 0.6 + R() * 0.5, 'rgba(220,230,255,.05)'); } },
    anim(x, W, H, T) { for (let k = 0; k < 7; k++) { const y = (k * 2.7) % H, xx = ((T * (0.6 + (k % 3) * 0.3) + k * 5) % (W + 6)) - 3; for (let j = 0; j < 4; j++) disc(x, xx + j * 0.7, y + Math.sin(j) * 0.2, 0.7, 'rgba(230,236,255,.05)'); } } },
  /* ---- Hall of Eternal Blossoms ---- */
  lbramble: { // thorns in the hedgerow: a mossy lawn ringed by briars, with the scattering spray marked in seeds
    paint(x, W, H) { grad(x, W, H, '#1e2a1a', '#0a100a'); const R = rng(21); for (let k = 0; k < 50; k++) disc(x, R() * W, R() * H, 0.05 + R() * 0.05, 'rgba(200,190,100,.16)');
      for (const s of [0, 1]) { x.strokeStyle = 'rgba(120,180,90,.14)'; x.lineWidth = 0.14; x.beginPath(); for (let t = 0; t <= 1; t += 0.02) { const xx = s ? W - 0.4 : 0.4; x.lineTo(xx + Math.sin(t * 30) * 0.3, t * H); } x.stroke(); for (let t = 0; t < H; t += 0.9) line(x, s ? W - 0.4 : 0.4, t, (s ? W - 0.4 : 0.4) + (s ? -0.4 : 0.4), t - 0.3, 'rgba(160,220,120,.16)', 0.06); }
      for (let k = 0; k < 9; k++) { const a = Math.PI / 2 + (k / 8 - 0.5) * 2; line(x, W / 2, 2.2, W / 2 + Math.cos(a) * 8, 2.2 + Math.sin(a) * 8, 'rgba(154,220,106,.05)', 0.4); } } },
  lbat: { // the lake of blood: dark crimson water with two burning shores and rotating ripples
    paint(x, W, H) { grad(x, W, H, '#2a0c12', '#0e0406'); for (const s of [0, 1]) { const g2 = x.createLinearGradient(s ? W : 0, 0, s ? W - 5 : 5, 0); g2.addColorStop(0, 'rgba(255,74,90,.14)'); g2.addColorStop(1, 'rgba(255,74,90,0)'); x.fillStyle = g2; x.fillRect(s ? W - 5 : 0, 0, 5, H); }
      for (let r = 1.5; r < 10; r += 1.6) ring(x, W / 2, H * 0.3, r, 'rgba(255,120,140,.06)', 0.05); },
    anim(x, W, H, T) { x.save(); x.translate(W / 2, H * 0.3); x.rotate(T * 0.25); for (let k = 0; k < 10; k++) { x.rotate(TAU / 10); disc(x, 3 + Math.sin(T + k) * 0.4, 0, 0.18, 'rgba(255,138,154,.12)'); } x.restore(); } },
  lgate: { // the dream mansion's gate: a checkerboard floor with missing tiles
    paint(x, W, H) { x.fillStyle = '#0c0a10'; x.fillRect(0, 0, W, H); const R = rng(33); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { if (R() < 0.06) continue; x.fillStyle = (i + j) % 2 ? 'rgba(232,224,240,.2)' : 'rgba(40,36,48,.9)'; x.fillRect(i + 0.04, j + 0.04, 0.92, 0.92); } } },
  lwitch: { // the starlit broom's sky: a field of stars and four satellite orbits
    paint(x, W, H) { grad(x, W, H, '#14142a', '#06060e'); const R = rng(51); for (let k = 0; k < 80; k++) disc(x, R() * W, R() * H, 0.03 + R() * 0.05, 'rgba(255,240,180,.28)'); for (let k = 0; k < 8; k++) star(x, R() * W, R() * H, 0.35, 'rgba(255,216,74,.1)'); ring(x, W / 2, H * 0.3, 2.6, 'rgba(255,216,74,.1)', 0.05); },
    anim(x, W, H, T) { for (let k = 0; k < 3; k++) { const f = ((T * 0.5 + k / 3) % 1), sx = (k * 7 + 3) % W; line(x, sx + f * 4, f * H * 0.6, sx + f * 4 - 0.9, f * H * 0.6 - 0.6, `rgba(255,240,180,${0.3 * (1 - f)})`, 0.05); } } },
  lkeeper: { // the two-heart shrine: a great yin-yang inlay with talisman borders
    paint(x, W, H) { grad(x, W, H, '#1e1830', '#0a0812'); const cx = W / 2, cy = H / 2, r = 5.2; x.globalAlpha = 0.1; disc(x, cx, cy, r, '#f4f4ff'); x.fillStyle = '#000'; x.beginPath(); x.arc(cx, cy, r, Math.PI / 2, Math.PI * 1.5); x.fill(); disc(x, cx, cy - r / 2, r / 2, '#f4f4ff'); disc(x, cx, cy + r / 2, r / 2, '#000'); x.globalAlpha = 1; ring(x, cx, cy, r, 'rgba(184,160,255,.18)', 0.08);
      for (let i = 0; i < W; i += 1.4) for (const y of [0.3, H - 0.9]) { x.fillStyle = 'rgba(244,236,216,.07)'; x.fillRect(i, y, 0.6, 0.6); } },
    anim(x, W, H, T) { x.save(); x.translate(W / 2, H / 2); x.rotate(T * 0.12); ring(x, 0, 0, 6, 'rgba(184,160,255,.06)', 0.3); x.restore(); } },
  lflorist: { // the sun garden: rows of tall sunflowers and drifting petals
    paint(x, W, H) { grad(x, W, H, '#2a2414', '#0e0a06'); for (let i = 1; i < W; i += 2.2) for (let j = 2; j < H; j += 3.2) { line(x, i, j, i, j + 1.2, 'rgba(120,180,90,.1)', 0.08); for (let k = 0; k < 8; k++) petal(x, i, j, (k / 8) * TAU, 0.55, 0.18, 'rgba(255,210,80,.1)'); disc(x, i, j, 0.2, 'rgba(90,60,30,.25)'); } },
    anim(x, W, H, T) { for (let k = 0; k < 7; k++) { const y = ((T * 0.7 + k * 2.9) % (H + 2)) - 1, xx = (k * 3.3 + Math.sin(T + k) * 1.2) % W; petal(x, xx, y, T + k, 0.45, 0.15, 'rgba(255,170,200,.2)'); } } },
  lbloom: { // full bloom: a vast flower opening under the parasol's shade
    paint(x, W, H) { grad(x, W, H, '#2a1424', '#0e060c'); const cx = W / 2, cy = H * 0.35; for (const [n, len, wid, col] of [[12, 9, 1.6, 'rgba(255,106,168,.07)'], [12, 6, 1.1, 'rgba(255,176,210,.08)'], [6, 3, 0.8, 'rgba(255,220,236,.1)']]) for (let k = 0; k < n; k++) petal(x, cx, cy, (k / n) * TAU + len, len, wid, col);
      x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(cx, cy - 3, 8, 3, 0, Math.PI, TAU); x.fill(); },
    anim(x, W, H, T) { x.save(); x.translate(W / 2, H * 0.35); x.rotate(-T * 0.1); for (let k = 0; k < 6; k++) petal(x, 0, 0, (k / 6) * TAU, 7, 0.4, 'rgba(255,190,220,.06)'); x.restore(); } },
  lorb: { // a nameless light: concentric halos on dark water
    paint(x, W, H) { grad(x, W, H, '#0e1a26', '#04080c'); for (let r = 1; r < 11; r += 1.3) ring(x, W / 2, H * 0.3, r, `rgba(200,240,255,${0.1 - r * 0.007})`, 0.06); },
    anim(x, W, H, T) { const r = (T * 1.5) % 10 + 1; ring(x, W / 2, H * 0.3, r, `rgba(200,240,255,${0.12 * (1 - r / 11)})`, 0.1); } },
  lmaid: { // the dream world's hall: a polished parquet with right-angle inlays
    paint(x, W, H) { grad(x, W, H, '#14202e', '#060a10'); for (let j = 0; j < H; j += 2) for (let i = 0; i < W; i += 2) { const v = ((i + j) / 2) % 2; for (let k = 0; k < 4; k++) v ? line(x, i, j + 0.5 * k + 0.25, i + 2, j + 0.5 * k + 0.25, 'rgba(122,216,232,.05)', 0.04) : line(x, i + 0.5 * k + 0.25, j, i + 0.5 * k + 0.25, j + 2, 'rgba(122,216,232,.05)', 0.04); }
      x.strokeStyle = 'rgba(255,106,122,.1)'; x.lineWidth = 0.08; for (let k = 0; k < 4; k++) { const sx = 3 + k * 4.5; x.beginPath(); x.moveTo(sx, 1); x.lineTo(sx, 6); x.lineTo(sx + 3, 6); x.stroke(); } } },
  langel: { // the dream world's sky: dawn light breaking through and a great beam's scar
    paint(x, W, H) { const g2 = x.createLinearGradient(0, 0, 0, H); g2.addColorStop(0, '#2a2440'); g2.addColorStop(1, '#0a0812'); x.fillStyle = g2; x.fillRect(0, 0, W, H); for (let k = 0; k < 96; k += 4) { const a = (k / 96) * TAU; line(x, W / 2, H * 0.28, W / 2 + Math.cos(a) * 14, H * 0.28 + Math.sin(a) * 14, 'rgba(255,232,160,.04)', 0.08); }
      x.fillStyle = 'rgba(255,244,192,.04)'; x.fillRect(W / 2 - 2, H * 0.28, 4, H); for (let k = 0; k < 12; k++) { const R = rng(k + 90); petal(x, R() * W, R() * H, R() * 6, 0.8, 0.25, 'rgba(244,244,255,.06)'); } },
    anim(x, W, H, T) { for (let k = 0; k < 4; k++) { const y = ((T * 0.5 + k * 4.1) % (H + 2)) - 1; petal(x, (k * 5.3 + Math.sin(T * 0.7 + k) * 2) % W, y, Math.PI / 2 + Math.sin(T + k) * 0.4, 0.7, 0.22, 'rgba(244,244,255,.14)'); } } },
  /* ---- Hall of Twin Dreams: each rival's dreamscape ---- */
  charm: { paint(x, W, H) { grad(x, W, H, '#2e1616', '#120808'); const R = rng(3); for (let k = 0; k < 18; k++) { x.save(); x.translate(R() * W, R() * H); x.rotate(R() * 6); x.fillStyle = 'rgba(244,236,216,.07)'; x.fillRect(-0.25, -0.45, 0.5, 0.9); x.fillStyle = 'rgba(255,90,90,.12)'; x.fillRect(-0.12, -0.25, 0.24, 0.5); x.restore(); } ring(x, W / 2, 2, 1.4, 'rgba(216,160,64,.14)', 0.15); } },
  lantern: { paint(x, W, H) { grad(x, W, H, '#221a30', '#0c0812'); const R = rng(11); for (let k = 0; k < 14; k++) disc(x, R() * W, R() * H, 0.3 + R() * 0.3, 'rgba(176,122,255,.08)'); },
    anim(x, W, H, T) { for (let k = 0; k < 6; k++) disc(x, (k * 1.9 + Math.sin(T * 0.7 + k) * 0.8) % W, (H - ((T * 0.5 + k * 2.3) % H)), 0.25, 'rgba(216,184,255,.14)'); } },
  star: { paint(x, W, H) { grad(x, W, H, '#16142a', '#06060c'); const R = rng(17); for (let k = 0; k < 60; k++) disc(x, R() * W, R() * H, 0.03 + R() * 0.04, 'rgba(255,240,180,.3)'); for (let k = 0; k < 6; k++) star(x, R() * W, R() * H, 0.3, 'rgba(255,216,74,.12)'); },
    anim(x, W, H, T) { const k = Math.floor(T / 2), f = (T / 2) % 1, R = rng(k + 1), sx = R() * W, sy = R() * H * 0.5; line(x, sx + f * 3, sy + f * 2, sx + f * 3 - 0.8, sy + f * 2 - 0.5, `rgba(255,240,180,${0.3 * (1 - f)})`, 0.05); } },
  needle: { paint(x, W, H) { grad(x, W, H, '#16202e', '#080c12'); x.setLineDash([0.3, 0.25]); for (let k = -H; k < W; k += 1.6) { line(x, k, 0, k + H, H, 'rgba(160,210,255,.08)', 0.05); line(x, k + H, 0, k, H, 'rgba(160,210,255,.05)', 0.05); } x.setLineDash([]); } },
  bastion: { paint(x, W, H) { grad(x, W, H, '#20242c', '#0c0e12'); for (let y = 0; y < H; y += 1) { line(x, 0, y, W, y, 'rgba(0,0,0,.3)', 0.05); for (let xx = (y % 2) * 1; xx < W; xx += 2) line(x, xx, y, xx, y + 1, 'rgba(0,0,0,.3)', 0.05); } x.fillStyle = 'rgba(200,208,224,.06)'; x.beginPath(); x.moveTo(W / 2 - 1.6, 1.6); x.lineTo(W / 2 + 1.6, 1.6); x.lineTo(W / 2 + 1.6, 3.2); x.lineTo(W / 2, 4.6); x.lineTo(W / 2 - 1.6, 3.2); x.fill(); } },
  bard: { paint(x, W, H) { grad(x, W, H, '#16261a', '#080e0a'); for (let s = 0; s < 3; s++) for (let l = 0; l < 5; l++) { x.strokeStyle = 'rgba(160,240,140,.07)'; x.lineWidth = 0.04; x.beginPath(); for (let xx = 0; xx <= W; xx += 0.25) x.lineTo(xx, 2 + s * 4 + l * 0.3 + Math.sin(xx * 0.6 + s) * 0.6); x.stroke(); } },
    anim(x, W, H, T) { for (let k = 0; k < 4; k++) { const xx = (T * 1.2 + k * 3) % W, y = 2 + (k % 3) * 4 + Math.sin(xx * 0.6 + (k % 3)) * 0.6; disc(x, xx, y + 0.6, 0.16, 'rgba(160,240,140,.2)'); line(x, xx + 0.15, y + 0.6, xx + 0.15, y - 0.1, 'rgba(160,240,140,.2)', 0.05); } } },
  tinker: { paint(x, W, H) { grad(x, W, H, '#2a2216', '#0e0a06'); }, anim(x, W, H, T) { for (const [cx, cy, r, s] of [[2.5, 3, 1.6, 1], [5.1, 3.6, 1.1, -1.45], [8.5, 8, 2, 0.8], [3, 10, 1.2, -1.2]]) { x.save(); x.translate(cx, cy); x.rotate(T * 0.4 * s); gear(x, 0, 0, r, 'rgba(216,160,80,.08)', Math.round(r * 7)); disc(x, 0, 0, r * 0.4, 'rgba(14,10,6,.8)'); x.restore(); } } },
  hourglass: { paint(x, W, H) { grad(x, W, H, '#142a2a', '#060e0e'); const cx = W / 2, cy = H / 2; ring(x, cx, cy, 4.4, 'rgba(90,220,200,.12)', 0.1); for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; line(x, cx + Math.cos(a) * 3.8, cy + Math.sin(a) * 3.8, cx + Math.cos(a) * 4.3, cy + Math.sin(a) * 4.3, 'rgba(168,255,240,.16)', 0.08); } },
    anim(x, W, H, T) { const cx = W / 2, cy = H / 2; line(x, cx, cy, cx + Math.cos(T * 0.5 - Math.PI / 2) * 3.4, cy + Math.sin(T * 0.5 - Math.PI / 2) * 3.4, 'rgba(168,255,240,.14)', 0.1); line(x, cx, cy, cx + Math.cos(T * 0.04 - Math.PI / 2) * 2.2, cy + Math.sin(T * 0.04 - Math.PI / 2) * 2.2, 'rgba(168,255,240,.14)', 0.14); } },
  scholar: { paint(x, W, H) { grad(x, W, H, '#2a1420', '#0e060a'); for (const r of [1.5, 3, 4.5]) ring(x, W / 2, H * 0.3, r, 'rgba(255,90,138,.08)', 0.05); x.strokeStyle = 'rgba(255,90,138,.1)'; x.lineWidth = 0.08; x.beginPath(); x.moveTo(W / 2, H * 0.3 - 5); x.lineTo(W / 2, H * 0.3 + 5); x.moveTo(W / 2 - 5, H * 0.3); x.lineTo(W / 2 + 5, H * 0.3); x.stroke(); },
    anim(x, W, H, T) { for (let k = 0; k < 5; k++) { const f = (T * 0.4 + k / 5) % 1; line(x, (k * 2.3 + 1) % W + f * 1.5, f * H, (k * 2.3 + 1) % W + f * 1.5 - 0.4, f * H - 0.9, `rgba(255,176,200,${0.25 * (1 - f)})`, 0.06); } } },
};

/** The cached floor for a stage at a given size in tiles (at most two kept). */
export function stageFloor(id, W, H) {
  const key = `${id}:${W}x${H}`; let c = cache.get(key); if (c) { cache.delete(key); cache.set(key, c); return c; }
  const S = STAGES[id]; if (!S) return null; c = document.createElement('canvas'); c.width = Math.ceil(W * RES); c.height = Math.ceil(H * RES); const x = c.getContext('2d'); x.scale(RES, RES); S.paint(x, W, H);
  cache.set(key, c); while (cache.size > 4) cache.delete(cache.keys().next().value); return c;
}

/**
 * Draw a stage over a rectangle of the world, cross-fading from the previous stage. `st` keeps { id, prev, t }.
 * x0/y0/W/H are in tiles; ox/oy is the world-to-screen offset; TS the tile size.
 */
export function drawStage(ctx, st, x0, y0, W, H, ox, oy, TS, T, alpha = 1) {
  const sx = x0 * TS + ox, sy = y0 * TS + oy; ctx.save(); ctx.beginPath(); ctx.rect(sx, sy, W * TS, H * TS); ctx.clip(); ctx.imageSmoothingEnabled = true;
  const k = Math.min(1, st.t / 1.2), layer = (id, a) => { if (!id || a <= 0) return; const f = stageFloor(id, W, H); if (!f) return; ctx.globalAlpha = a * alpha; ctx.drawImage(f, sx, sy, W * TS, H * TS);
    const S = STAGES[id]; if (S.anim) { ctx.save(); ctx.translate(sx, sy); ctx.scale(TS, TS); S.anim(ctx, W, H, T); ctx.restore(); } };
  layer(st.prev, 1 - k); layer(st.id, k); ctx.restore(); ctx.globalAlpha = 1;
}
/** Advance a stage state toward `id` (call every frame). */
export function stepStage(st, id, dt) { if (id && id !== st.id) { st.prev = st.t >= 1.2 || !st.prev ? st.id : st.prev; st.id = id; st.t = 0; } st.t = (st.t || 0) + dt; }
