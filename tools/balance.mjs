// Proposes enemy HP from a model of the player's damage at the point in the game where each enemy is met.
const D = await import('../src/game/data.js');
const SP = (await import('../src/game/setpieces.js')).SETPIECES;
const { ENEMIES, ZONES, REGIONS, DUNGEONS, CLASSES } = D;
const ZL = [0.4, 1.3, 2.6, 3.9, 5.3], DL = { 1: 1.4, 2: 2.5, 3: 3.5, 4: 4.5, 5: 5.5, 6: 6 };
// player at progress L: weapon tier ~L, ATT and DEX grow from 12 to 75
const W = Object.fromEntries([...new Set(Object.values(CLASSES).map((c) => c.weapon))].map((w) => [w, D.item(`w:${w}:0`)]));
const WT = { bow: [24, 1, 0.9], staff: [38, 1, 0.75], sword: [52, 1, 1.0], wand: [20, 2, 0.85], dagger: [34, 1, 1.4], katana: [46, 1, 1.05] };
export function dps(L, def) {
  const T = Math.min(6, Math.round(L)), stat = Math.min(75, 12 + 10.5 * L), am = 0.5 + stat / 50, rate = 1.5 + 6.5 * (stat / 75);
  let tot = 0; for (const [, [d, n, r]] of Object.entries(WT)) { const hit = d * (1 + 0.32 * T) * am; tot += n * r * rate * Math.max(hit - def, hit * 0.15); }
  return (tot / Object.keys(WT).length) * 1.15; // +15% for the ability
}
const role = {}; const set = (id, L, ttk, why) => { if (!ENEMIES[id]) return; const o = role[id]; if (!o || L < o.L) role[id] = { L, ttk, why }; };
// realm
ZONES.forEach((z, i) => { z.enemies.forEach((id) => set(id, ZL[i], 0, 'realm mob Z' + i)); if (z.boss) set(z.boss, ZL[i], 45, 'realm boss Z' + i); });
REGIONS.forEach((r) => { r.pool.forEach((id) => set(id, ZL[r.zone], 0, 'realm mob R' + r.zone)); set(r.boss, ZL[r.zone], 35, 'region boss R' + r.zone); set(r.piece, ZL[r.zone], 7, 'region ward R' + r.zone); });
const hostL = (x) => { const zs = REGIONS.filter((r) => r.extras?.includes(x)).map((r) => ZL[r.zone]); return zs.length ? zs.reduce((a, b) => a + b) / zs.length : null; };
for (const [k, S] of Object.entries(SP)) { const L = hostL(k); if (L == null) continue; set(S.boss || k, k === 'blossom' ? 5.3 : k === 'sinkhole' ? 4.5 : L, S.boss ? 20 : k === 'blossom' ? 30 : 25, 'set piece ' + k); }
for (const [x, id, t] of [['nest', 'nest', 8], ['obelisk', 'obelisk', 30], ['obelisk', 'crystal', 5], ['wagon', 'wagon', 10], ['wagon', 'reveler', 0]]) { const L = hostL(x); if (L != null) set(id, L, t, 'event ' + x); }
// dungeons
for (const [k, d] of Object.entries(DUNGEONS)) { const L = DL[d.minLt]; if (d.layout === 'stage' || ['prayer', 'waning', 'bloomhall', 'duel', 'village'].includes(k)) continue;
  (d.mobs || []).forEach((id) => set(id, L, 0, 'dungeon mob ' + k)); if (d.heavy) set(d.heavy.id, L, 7, 'heavy ' + k); if (d.mini) set(d.mini, L, 12, 'mini ' + k); if (d.keeper) set(d.keeper, L, 10, 'keeper ' + k);
  set(d.boss, L, d.finale ? 80 : 40, 'dungeon boss ' + k); }
// the shrine halls (prayer, waning, bloom): about 10 seconds of fire per spell phase; their parts a few seconds each
const PH = { lanternwarden: 3, chimetree: 2, kiteimp: 2, giltcrane: 2, stormhound: 2, lotuswheel: 2, komainu: 3, brasscrawler: 2, hollowarmor: 2, astronomer: 2, eclipsemirror: 5, skyleviathan: 5, lbramble: 3, lbat: 2, lgate: 2, lwitch: 2, lkeeper: 6, lflorist: 3, lbloom: 8, lorb: 2, lmaid: 2, langel: 2 };
for (const [id, n] of Object.entries(PH)) set(id, 6, n * 10, 'hall boss (' + n + ' phases)');
for (const id of ['planet0', 'planet1', 'planet2', 'planet3']) set(id, 6, 5, 'hall part');
for (const id of ['lbit0', 'lbit1', 'lbit2', 'lbit3']) set(id, 6, 4, 'hall part');
for (const id of ['votive0', 'votive1', 'votive2', 'votive3', 'votive4']) set(id, 6, 7, 'hall part');
set('chertgolem', 5.5, 7, 'putty heavy'); set('sovpillar', 6, 6, 'keep pillar'); set('thief', 3, 3, 'realm loot imp'); set('claybit', 5.5, 0.8, 'putty add'); set('minimegamoth', 2.5, 0.8, 'maze add'); set('bloom', 6, 2, 'blossom add');
export { role };
// mob TTK by loot tier: tougher monsters take longer
const mobT = (lt) => [0.8, 1.1, 1.5, 1.9, 2.3, 2.7, 3.0][lt] ?? 2.5;
export const out = [];
for (const [id, r] of Object.entries(role)) { const e = ENEMIES[id]; if (e.hp >= 1e8) continue; const ttk = r.ttk || mobT(e.lt); const hp = Math.round((dps(r.L, e.def) * ttk) / 10) * 10; out.push([id, e.hp, hp, (e.hp / dps(r.L, e.def)).toFixed(1) + 's', ttk + 's', r.why, 'L' + r.L.toFixed(1), 'def ' + e.def]); }
if (process.argv[2] === 'print') for (const o of out.sort((a, b) => a[2] - b[2])) console.log(o.join('\t'));
if (process.argv[2] === 'json') console.log(JSON.stringify(Object.fromEntries(out.map((o) => [o[0], o[2]]))));
