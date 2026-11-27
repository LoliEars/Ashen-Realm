// Enchantments. An enchanted item ("<base>@<rarity>:<seed>") has one slot per rarity level (Uncommon 1 … Divine 4).
// Each slot rolls one enchantment the item is eligible for, at level I-IV (higher rarities roll higher levels), and an
// enchantment is never rolled next to one it is incompatible with (by label, as in the design table). Legendary and
// Divine items have a small chance per slot of a named unique enchantment (at most one per item).
// Flat stat effects are folded into the item's bonus; everything else (relative and conversion bonuses, weapon and
// ability modifiers, regeneration, resistances, procs, summons) is applied by the engine through installEnchants().
export const ROMAN = ['I', 'II', 'III', 'IV'];
const K8 = ['atk', 'def', 'dex', 'mp', 'hp', 'spd', 'vit', 'wis'];
const NAME = { atk: 'Attack', def: 'Defense', dex: 'Dexterity', mp: 'Mana', hp: 'Life', spd: 'Speed', vit: 'Vitality', wis: 'Wisdom' };
const UP = { atk: 'ATT', def: 'DEF', dex: 'DEX', mp: 'MP', hp: 'HP', spd: 'SPD', vit: 'VIT', wis: 'WIS' };
const LAB = { atk: 'ATTACK', def: 'DEFENSE', dex: 'DEXTERITY', mp: 'MANA', hp: 'LIFE', spd: 'SPEED', vit: 'VITALITY', wis: 'WISDOM' };
const FLAT = { atk: [1.4, 2.2, 3, 3.8], def: [1.4, 2.2, 3, 3.8], dex: [1.4, 2.2, 3, 3.8], mp: [20, 30, 40, 50], hp: [15, 20, 25, 30], spd: [2.2, 3.4, 4.6, 5.8], vit: [1.8, 2.8, 3.8, 4.8], wis: [1.8, 2.8, 3.8, 4.8] };
const DUAL = { atk: [0.7, 1.1, 1.5, 1.9], def: [0.7, 1.1, 1.5, 1.9], dex: [0.7, 1.1, 1.5, 1.9], mp: [10, 15, 20, 25], hp: [7.5, 10, 12.5, 15], spd: [1.1, 1.7, 2.3, 2.9], vit: [0.9, 1.4, 1.9, 2.4], wis: [0.9, 1.4, 1.9, 2.4] };
const TRADE = { atk: [2, 3, 4, 5], def: [2, 3, 4, 5], dex: [2, 3, 4, 5], mp: [30, 40, 55, 65], hp: [20, 25, 35, 40], spd: [4, 5, 7, 8], vit: [3.6, 4.6, 5.6, 6.6], wis: [3.6, 4.6, 5.6, 6.6] };
const P7 = [7, 10, 13, 16], P6 = [6, 8, 10, 12], P075 = [0.75, 1, 1.25, 1.5], P60 = [60, 80, 100, 120], P55 = [55, 70, 85, 100];
const relPct = (k) => (k === 'def' || k === 'mp' || k === 'hp' ? P6 : P7);
const convPct = (from, to) => {
  if (to === 'mp' || to === 'hp') { if (from === 'hp') return P6; if (from === 'mp') return [4, 6, 8, 10]; return from === 'atk' || from === 'dex' || from === 'spd' ? P60 : P55; }
  if (from === 'mp' || from === 'hp') return P075; return from === 'def' ? P6 : P7;
};
const fmt = (v) => String(+v.toFixed(2));
const pct = (v) => `${fmt(v)}%`;

/** The full table: { id, name, cat, el (eligible kinds), lab, inc, lv: (i) => effect object, text: (i) => string }. */
export const ENCHANTS = {};
const add = (id, o) => { ENCHANTS[id] = { id, el: ['weapon', 'ability', 'armor', 'ring'], ...o }; };
for (const k of K8) {
  add(`flat_${k}`, { name: `${NAME[k]} Bonus`, cat: 'flat', lab: ['SINGLESTAT', LAB[k], 'FLATBONUS'], inc: ['SINGLESTAT'], lv: (i) => ({ stat: { [k]: FLAT[k][i] } }), text: (i) => `+${fmt(FLAT[k][i])} ${UP[k]}` });
  add(`rel_${k}`, { name: `Relative ${NAME[k]} Bonus`, cat: 'rel', lab: ['SINGLESTAT', LAB[k], 'RELATIVEBONUS'], inc: ['SINGLESTAT'], lv: (i) => ({ conv: [[k, k, relPct(k)[i] / 100]] }), text: (i) => `+${pct(relPct(k)[i])} ${UP[k]} of Bonus ${UP[k]}` });
  for (const f of K8) if (f !== k) add(`conv_${f}_${k}`, { name: `${NAME[f]} To ${NAME[k]} Bonus`, cat: 'conv', lab: ['SINGLESTAT', LAB[k], 'CONVERSIONBONUS'], inc: ['SINGLESTAT'], lv: (i) => ({ conv: [[f, k, convPct(f, k)[i] / 100]] }), text: (i) => `+${pct(convPct(f, k)[i])} ${UP[k]} of Bonus ${UP[f]}` });
}
for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { const x = K8[a], y = K8[b]; if (x === y) continue;
  if (a < b) add(`dual_${x}_${y}`, { name: `${NAME[x]} ${NAME[y]} Bonus`, cat: 'dual', lab: ['DUALSTAT', LAB[x], LAB[y], 'FLATBONUS'], inc: ['DUALSTAT'], lv: (i) => ({ stat: { [x]: DUAL[x][i], [y]: DUAL[y][i] } }), text: (i) => `+${fmt(DUAL[x][i])} ${UP[x]}, +${fmt(DUAL[y][i])} ${UP[y]}` });
  add(`trade_${x}_${y}`, { name: `${NAME[x]} ${NAME[y]} Tradeoff`, cat: 'trade', lab: ['DUALSTAT', LAB[x], LAB[y], 'TRADEOFF'], inc: ['DUALSTAT'], lv: (i) => ({ stat: { [x]: TRADE[x][i], [y]: -FLAT[y][i] } }), text: (i) => `+${fmt(TRADE[x][i])} ${UP[x]}, -${fmt(FLAT[y][i])} ${UP[y]}` }); }
add('summontrade', { name: 'Summon Power Stat Mod Multiplier Tradeoff', cat: 'ability', el: ['robe'], lab: ['DUALSTAT', 'STATMODMULT', 'SUMMONPOWER', 'MPCOSTREDUCTION', 'TRADEOFF'], inc: ['STATMODMULT', 'MPCOSTREDUCTION'],
  lv: (i) => ({ summon: [2, 3, 4, 5][i], statmod: -[4, 11, 18, 25][i] / 100 }), text: (i) => `+${[2, 3, 4, 5][i]} Summon Power (summons deal +${[2, 3, 4, 5][i] * 10}% damage), -${[4, 11, 18, 25][i]}% ability power` });
add('loot', { name: 'Loot Bonus', cat: 'reward', lab: ['REWARDBONUS', 'LOOT'], inc: ['REWARDBONUS'], lv: (i) => ({ loot: [1, 1.5, 2, 2.5][i] / 100 }), text: (i) => `+${pct([1, 1.5, 2, 2.5][i])} Loot Drop Rate` });
add('xp', { name: 'XP Bonus', cat: 'reward', lab: ['REWARDBONUS', 'XP'], inc: ['REWARDBONUS'], lv: (i) => ({ xp: (i + 2) / 100 }), text: (i) => `+${i + 2}% XP Gain` });
add('dust', { name: 'Dust Bonus', cat: 'reward', lab: ['REWARDBONUS', 'DUST'], inc: ['REWARDBONUS'], lv: (i) => ({ dust: (i + 2) / 100 }), text: (i) => `+${i + 2}% Dust Drop Rate` });
const W = ['weapon'], WR = ['weapon', 'ring'], AB = ['ability'], ABR = ['ability', 'ring'], AR = ['armor'], ARR = ['armor', 'ring'];
add('wdmg', { name: 'Damage Bonus', cat: 'weapon', el: W, lab: ['DAMAGE', 'WEAPONDAMAGE'], inc: ['WEAPONDAMAGE', 'WEAPONFIRERATE'], lv: (i) => ({ wdmg: (i + 2) / 100 }), text: (i) => `+${i + 2}% Weapon Damage` });
add('wrate', { name: 'FireRate Bonus', cat: 'weapon', el: W, lab: ['DAMAGE', 'WEAPONFIRERATE'], inc: ['WEAPONDAMAGE', 'WEAPONFIRERATE'], lv: (i) => ({ wrate: (i + 2) / 100 }), text: (i) => `+${i + 2}% Fire Rate` });
add('wdmgtrade', { name: 'Damage Tradeoff', cat: 'weapon', el: W, lab: ['DAMAGE', 'WEAPONDAMAGE', 'TRADEOFF'], inc: ['WEAPONDAMAGE', 'WEAPONFIRERATE'], lv: (i) => ({ wdmg: [5, 7.5, 10, 12.5][i] / 100, wrate: -(i + 2) / 100 }), text: (i) => `+${pct([5, 7.5, 10, 12.5][i])} Weapon Damage, -${i + 2}% Fire Rate` });
add('wratetrade', { name: 'FireRate Tradeoff', cat: 'weapon', el: W, lab: ['DAMAGE', 'WEAPONFIRERATE', 'TRADEOFF'], inc: ['WEAPONDAMAGE', 'WEAPONFIRERATE'], lv: (i) => ({ wrate: [5, 7.5, 10, 12.5][i] / 100, wdmg: -(i + 2) / 100 }), text: (i) => `+${pct([5, 7.5, 10, 12.5][i])} Fire Rate, -${i + 2}% Weapon Damage` });
add('wlife', { name: 'Projectile Lifetime Bonus', cat: 'weapon', el: W, lab: ['WEAPONRANGE', 'LIFETIME'], inc: ['WEAPONRANGE'], lv: (i) => ({ wlife: (4 + i * 2) / 100 }), text: (i) => `+${4 + i * 2}% Projectile Lifetime` });
add('wspd', { name: 'Projectile Speed Bonus', cat: 'weapon', el: W, lab: ['WEAPONRANGE', 'PROJSPEED'], inc: ['WEAPONRANGE'], lv: (i) => ({ wspd: (4 + i * 2) / 100 }), text: (i) => `+${4 + i * 2}% Projectile Speed` });
const BOOST = { atk: [5, 6, 7, 8], def: [7, 8, 9, 10], dex: [5, 6, 7, 8], vit: [7, 8, 9, 10], wis: [7, 8, 9, 10] };
const TRIG = { shoot: { label: 'OnShoot', el: WR, chance: 0.03, dur: 6, lab: 'ONSHOOT', when: 'on Shoot' }, ability: { label: 'OnAbility', el: ABR, chance: 0.3, dur: 8, lab: 'ONABILITY', when: 'on Ability Use' }, hit: { label: 'OnHit', el: ARR, chance: 0.5, dur: 12, lab: 'ONHIT', when: 'on Hit for at least 20 Damage' } };
for (const [t, T] of Object.entries(TRIG)) {
  for (const k of Object.keys(BOOST)) add(`${t}_${k}`, { name: `${T.label} ${NAME[k]} Boost`, cat: 'proc', el: T.el, lab: [T.lab, `${T.lab}STAT`, 'PROC', 'STATBOOST', LAB[k], `PROC${LAB[k]}`], inc: [`${T.lab}STAT`, `PROC${LAB[k]}`],
    lv: (i) => ({ procs: [{ trig: t, chance: T.chance, cd: 15, kind: 'stat', stat: k, v: BOOST[k][i], dur: T.dur }] }), text: (i) => `${T.chance * 100}% chance ${T.when} to gain +${BOOST[k][i]} ${UP[k]} for ${T.dur}s (15s cooldown)` });
  add(`${t}_heal`, { name: `${T.label} Heal`, cat: 'proc', el: T.el, lab: ['RECOVERY', T.lab, 'PROC', 'HEAL'], inc: ['HEAL'], lv: (i) => ({ procs: [{ trig: t, chance: T.chance, cd: 15, kind: 'heal', v: 20 + i * 10, below: 0.9 }] }), text: (i) => `${T.chance * 100}% chance ${T.when} while below 90% HP to heal ${20 + i * 10} HP (15s cooldown)` });
  add(`${t}_magic`, { name: `${T.label} Magic`, cat: 'proc', el: T.el, lab: ['RECOVERY', T.lab, 'PROC', 'MAGIC'], inc: ['MAGIC'], lv: (i) => ({ procs: [{ trig: t, chance: T.chance, cd: 15, kind: 'magic', v: 20 + i * 10, below: 0.8 }] }), text: (i) => `${T.chance * 100}% chance ${T.when} while below 80% MP to restore ${20 + i * 10} MP (15s cooldown)` });
}
add('mpcost', { name: 'MP Cost Reduction', cat: 'ability', el: AB, lab: ['CASTING', 'MPCOSTREDUCTION'], inc: ['MPCOSTREDUCTION', 'STATMODMULT'], lv: (i) => ({ mpcost: (4 + i * 2) / 100 }), text: (i) => `${4 + i * 2}% Reduced MP Cost` });
add('statmod', { name: 'Stat Mod Multiplier', cat: 'ability', el: AB, lab: ['CASTING', 'STATMODMULT'], inc: ['MPCOSTREDUCTION', 'STATMODMULT'], lv: (i) => ({ statmod: (6 + i * 3) / 100 }), text: (i) => `+${6 + i * 3}% ability power` });
add('mregen', { name: 'Flat Mana Regeneration', cat: 'regen', el: ABR, lab: ['RECOVERY', 'MANAREGEN', 'FLATREGEN'], inc: ['MANAREGEN'], lv: (i) => ({ mregen: i + 2 }), text: (i) => `+${i + 2} MP regen per second, doubled out of combat` });
add('mregenp', { name: 'Percentage Mana Regeneration', cat: 'regen', el: ABR, lab: ['RECOVERY', 'MANAREGEN', 'PERCENTAGEREGEN'], inc: ['MANAREGEN'], lv: (i) => ({ mregenPct: P075[i] / 100 }), text: (i) => `+${pct(P075[i])} of max MP regen per second, doubled out of combat` });
add('lregen', { name: 'Flat Life Regeneration', cat: 'regen', el: ARR, lab: ['RECOVERY', 'LIFEREGEN', 'FLATREGEN'], inc: ['LIFEREGEN'], lv: (i) => ({ lregen: 4 + i * 2 }), text: (i) => `+${4 + i * 2} HP regen per second, doubled out of combat` });
add('lregenp', { name: 'Percentage Life Regeneration', cat: 'regen', el: ARR, lab: ['RECOVERY', 'LIFEREGEN', 'PERCENTAGEREGEN'], inc: ['LIFEREGEN'], lv: (i) => ({ lregenPct: [0.5, 0.75, 1, 1.25][i] / 100 }), text: (i) => `+${pct([0.5, 0.75, 1, 1.25][i])} of max HP regen per second, doubled out of combat` });
add('dr', { name: 'Damage Resistance', cat: 'armor', el: AR, lab: ['DURABILITY', 'DAMAGERESISTANCE'], inc: ['DAMAGERESISTANCE'], lv: (i) => ({ dr: (i + 2) / 100 }), text: (i) => `Reduces incoming damage by ${i + 2}%` });
for (const s of ['berserk', 'armored', 'damaging', 'energized', 'healing']) { const N = s[0].toUpperCase() + s.slice(1);
  add(`hit_${s}`, { name: `OnHit ${N}`, cat: 'proc', el: ARR, lab: ['ONHIT', 'PROC', s.toUpperCase()], inc: [s.toUpperCase()], lv: (i) => ({ procs: [{ trig: 'hit', chance: [0.2, 0.25, 0.3, 0.35][i], cd: 20, kind: 'status', st: s, dur: 4 + i }] }), text: (i) => `${[20, 25, 30, 35][i]}% chance on Hit for at least 20 Damage to gain ${N} for ${4 + i}s (20s cooldown)` }); }
add('hit_retal', { name: 'OnHit Retaliation', cat: 'proc', el: ARR, lab: ['DAMAGE', 'ONHIT', 'PROC', 'BULLETCREATE'], inc: ['BULLETCREATE'], lv: (i) => ({ procs: [{ trig: 'hit', chance: (2 + i) / 10, cd: 3, kind: 'retal', v: 950 + i * 150 }] }), text: (i) => `${(2 + i) * 10}% chance on Hit for at least 20 Damage to retaliate with a ${950 + i * 150} damage projectile (3s cooldown)` });
// named unique enchantments: one level only
const U = (id, name, el, lab, inc, fx, text) => add(id, { name, cat: 'unique', el, lab: [...lab, 'UNIQUE'], inc: [...inc, 'UNIQUE'], unique: true, lv: () => fx, text: () => text });
U('shaitan', "Shaitan's Might", ['weapon', 'ability', 'armor', 'ring'], ['SINGLESTAT', 'ATTACK', 'FLATBONUS'], ['SINGLESTAT'], { stat: { atk: 5 } }, '+5 ATT');
U('sandstone', 'Sandstone Resilience', ['weapon', 'ability', 'armor', 'ring'], ['SINGLESTAT', 'DEFENSE', 'FLATBONUS'], ['SINGLESTAT'], { stat: { def: 5 } }, '+5 DEF');
U('pirate', "Pirate's Expertise", ['weapon', 'ability', 'armor', 'ring'], ['SINGLESTAT', 'DEXTERITY', 'FLATBONUS'], ['SINGLESTAT'], { stat: { dex: 5 } }, '+5 DEX');
U('mermaid', 'Mermaid Magic', ['weapon', 'ability', 'armor', 'ring'], ['SINGLESTAT', 'MANA', 'FLATBONUS'], ['SINGLESTAT'], { stat: { mp: 65 } }, '+65 MP');
U('vampiric', 'Vampiric Lifeforce', ['weapon', 'ability', 'armor', 'ring'], ['SINGLESTAT', 'LIFE', 'FLATBONUS'], ['SINGLESTAT'], { stat: { hp: 40 } }, '+40 HP');
U('stheno', "Stheno's Swiftness", ['weapon', 'ability', 'armor', 'ring'], ['SINGLESTAT', 'SPEED', 'FLATBONUS'], ['SINGLESTAT'], { stat: { spd: 8 } }, '+8 SPD');
U('crystalline', 'Crystalline Vigor', ['weapon', 'ability', 'armor', 'ring'], ['SINGLESTAT', 'VITALITY', 'FLATBONUS'], ['SINGLESTAT'], { stat: { vit: 6.6 } }, '+6.6 VIT');
U('avalon', "Avalon's Intellect", ['weapon', 'ability', 'armor', 'ring'], ['SINGLESTAT', 'WISDOM', 'FLATBONUS'], ['SINGLESTAT'], { stat: { wis: 6.6 } }, '+6.6 WIS');
U('jester', "Jester's Trick", ['weapon', 'ability', 'armor', 'ring'], ['DUALSTAT', 'FLATBONUS'], ['DUALSTAT'], { stat: { hp: 10, mp: 10, atk: 1, def: 1, dex: 1, spd: 1, vit: 1, wis: 1 } }, '+10 HP and MP, +1 to every other stat');
U('flurry', 'Flurry of Blows', W, ['DAMAGE', 'TRADEOFF', 'WEAPONFIRERATE'], ['WEAPONDAMAGE', 'WEAPONFIRERATE'], { wrate: 0.35, wdmg: -0.2 }, '+35% Fire Rate, -20% Weapon Damage');
U('overwhelm', 'Overwhelming Strikes', W, ['DAMAGE', 'TRADEOFF', 'WEAPONFIRERATE'], ['WEAPONDAMAGE', 'WEAPONFIRERATE'], { wdmg: 0.35, wrate: -0.2 }, '+35% Weapon Damage, -20% Fire Rate');
U('unholy', 'Unholy Spirits', W, ['DAMAGE', 'TRADEOFF', 'WEAPONFIRERATE'], ['WEAPONDAMAGE', 'WEAPONFIRERATE'], { spirits: 1 }, '10% chance on Shoot to call an Unholy Spirit that attacks nearby foes for 150 damage per second for 5s (0.4s cooldown)');
U('lucky', 'Lucky Streak', ['ring'], ['DUALREWARDBONUS'], ['DUALREWARDBONUS'], { xp: 0.03, loot: 0.03, dust: 0.03 }, '+3% XP, +3% Loot, +3% Dust');
U('geb', 'Ascension of Geb', W, ['DUALSTAT', 'FLATBONUS'], ['DUALSTAT'], { stat: { hp: 25, mp: 25, atk: 3 } }, '+25 HP, +25 MP, +3 ATT');
U('overload', 'Augment: Overload', W, ['DAMAGE', 'WEAPONDAMAGE', 'TRADEOFF', 'SINGLESTAT', 'LIFE'], ['WEAPONDAMAGE', 'WEAPONFIRERATE', 'SINGLESTAT'], { wdmg: 0.08, stat: { hp: -30 } }, '+8% Weapon Damage, -30 HP');
U('overdrive', 'Augment: Overdrive', W, ['DAMAGE', 'WEAPONFIRERATE', 'TRADEOFF', 'SINGLESTAT', 'DEFENSE'], ['WEAPONDAMAGE', 'WEAPONFIRERATE', 'SINGLESTAT'], { wrate: 0.08, stat: { def: -5 } }, '+8% Fire Rate, -5 DEF');
U('nut', 'Ascension of Nut', AB, ['DUALSTAT', 'FLATBONUS'], ['DUALSTAT'], { stat: { hp: 25, mp: 25, wis: 3 } }, '+25 HP, +25 MP, +3 WIS');
U('battery', 'Arcane Battery', AB, ['SINGLESTAT', 'MANA', 'FLATBONUS'], ['SINGLESTAT'], { stat: { mp: 95 } }, '+95 MP');
U('bes', 'Ascension of Bes', AR, ['DUALSTAT', 'FLATBONUS'], ['DUALSTAT'], { stat: { hp: 25, mp: 25, def: 3 } }, '+25 HP, +25 MP, +3 DEF');
U('candy', 'Candy-Coated', AR, ['DUALSTAT', 'TRADEOFF', 'FLATBONUS', 'DEFENSE'], ['DUALSTAT'], { stat: { def: 10, dex: -5 } }, '+10 DEF, -5 DEX');
U('freezing', 'Freezing Regeneration', AR, ['FLATREGEN', 'LIFEREGEN', 'RECOVERY', 'HEALING'], ['LIFEREGEN', 'HEALING'], { lregen: 6, procs: [{ trig: 'hit', chance: 1, cd: 20, kind: 'hot', v: 85, dur: 2, belowHp: 0.4 }] }, '+6 HP regen per second (doubled out of combat). On Hit below 40% HP: heal 85 HP per second for 2s (20s cooldown)');
U('frostbarrier', 'Frost Barrier', AR, ['DAMAGERESISTANCE', 'ARMORED', 'DURABILITY'], ['DAMAGERESISTANCE', 'ARMORED'], { dr: 0.03, procs: [{ trig: 'hit', chance: 1, cd: 20, kind: 'frost', v: 5, dur: 4, belowHp: 0.8 }] }, '+3% damage reduction. On Hit below 80% HP: +5 DEF and Armored for 4s (20s cooldown)');
U('permafrost', 'Permafrost Magic', AB, ['RECOVERY', 'FLATREGEN', 'MANAREGEN', 'ENERGIZED'], ['MANAREGEN', 'ENERGIZED'], { mregen: 3, procs: [{ trig: 'ability', chance: 1, cd: 20, kind: 'mot', v: 75, dur: 2, belowMp: 0.5 }] }, '+3 MP regen per second (doubled out of combat). On Ability below 50% MP: restore 75 MP per second for 2s (20s cooldown)');
U('golems', 'Snow Golems', AB, ['MPCOSTREDUCTION', 'SUMMON'], ['MPCOSTREDUCTION', 'STATMODMULT', 'SUMMON'], { mpcost: 0.06, procs: [{ trig: 'ability', chance: 1, cd: 10, kind: 'golem', dur: 8 }] }, '6% reduced MP cost. On Ability: a snow golem follows you for 8s, attacking nearby foes and slowing them (10s cooldown)');
U('eternal', 'Eternal Restoration', ['ring'], ['MANAREGEN', 'FLATREGEN', 'LIFEREGEN', 'RECOVERY'], ['LIFEREGEN', 'MANAREGEN'], { lregen: 8, mregen: 4 }, '+8 HP and +4 MP regen per second, doubled out of combat');
U('razor', 'Razor Shards', W, ['WEAPONDAMAGE', 'BULLETCREATE'], ['WEAPONDAMAGE', 'BULLETCREATE'], { wdmg: 0.03, shards: 1 }, '+3% Weapon Damage. On Shoot: fire 2 piercing ice shards dealing 35 armor-piercing damage each (0.4s cooldown)');

const CAT_W = { flat: 22, rel: 7, conv: 9, dual: 12, trade: 9, reward: 6, weapon: 14, ability: 12, regen: 9, armor: 6, proc: 14 };
const kindsOf = (base) => { const k = [base.kind]; if (base.kind === 'armor' && base.at === 'robe') k.push('robe'); return k; };
/** Roll the enchantments for an item deterministically from its seed. Returns [{ id, lv }]. */
export function rollEnchants(base, rarity, slots, rnd, keep = []) {
  const kinds = kindsOf(base), out = [], labs = new Set(), incs = new Set(), eligible = (e) => e.el.some((k) => kinds.includes(k));
  for (const en of keep) if (en) { const e = ENCHANTS[en.id]; if (e) { e.lab.forEach((l) => labs.add(l)); e.inc.forEach((l) => incs.add(l)); } } // locked enchantments stay and constrain the rest
  const ok = (e) => !out.some((o) => o.id === e.id) && !keep.some((o) => o?.id === e.id) && !e.lab.some((l) => incs.has(l)) && !e.inc.some((l) => labs.has(l));
  const lvBase = [0, 0, 1, 1, 2][rarity] ?? 0;
  for (let s = 0; s < slots; s++) {
    if (keep[s]) { out.push(keep[s]); continue; }
    let pick = null;
    if (rarity >= 3 && rnd() < 0.07) { const L = Object.values(ENCHANTS).filter((e) => e.unique && eligible(e) && ok(e)); if (L.length) pick = L[Math.floor(rnd() * L.length)]; }
    if (!pick) { const by = {}; for (const e of Object.values(ENCHANTS)) if (!e.unique && eligible(e) && ok(e)) (by[e.cat] ||= []).push(e);
      const cats = Object.keys(by), tot = cats.reduce((a, c) => a + CAT_W[c], 0); if (!tot) break; let r = rnd() * tot, cat = cats[0]; for (const c of cats) { r -= CAT_W[c]; if (r <= 0) { cat = c; break; } } const L = by[cat]; pick = L[Math.floor(rnd() * L.length)]; }
    const lv = pick.unique ? 0 : Math.min(3, lvBase + Math.floor(rnd() * 2)); out.push({ id: pick.id, lv }); for (const l of pick.lab) labs.add(l); for (const l of pick.inc) incs.add(l);
  }
  return out;
}
/** Explicit enchant lists in item ids ("id.lv*|id.lv", * = locked). */
export const parseEnchants = (txt) => txt.split('|').filter(Boolean).map((t) => { const lock = t.endsWith('*'), [id, lv] = (lock ? t.slice(0, -1) : t).split('.'); return { id, lv: +lv || 0, lock }; }).filter((e) => ENCHANTS[e.id]);
export const writeEnchants = (list) => list.map((e) => `${e.id}.${e.lv}${e.lock ? '*' : ''}`).join('|');
/** Dust to reroll an item: more for higher rarities, and each locked enchantment makes it dearer. */
export const rerollCost = (rarity, locks) => Math.round([0, 20, 40, 80, 150][rarity] * 1.6 ** locks);
export const enchantName = (en) => { const E = ENCHANTS[en.id]; return E ? (E.unique ? E.name : `${E.name} ${ROMAN[en.lv]}`) : en.id; };
export const enchantText = (en) => ENCHANTS[en.id]?.text(en.lv) || '';
/** Flat stats an enchantment adds to its item. */
export const enchantStats = (en) => ENCHANTS[en.id]?.lv(en.lv).stat || null;

/** Sum the non-flat effects of every equipped enchantment. */
export function aggregate(items) {
  const A = { conv: [], loot: 0, xp: 0, gold: 0, dust: 0, wdmg: 0, wrate: 0, wlife: 0, wspd: 0, mpcost: 0, statmod: 0, summon: 0, mregen: 0, mregenPct: 0, lregen: 0, lregenPct: 0, dr: 0, procs: [], spirits: 0, shards: 0 };
  for (const it of items) for (const en of it?.ench || []) { const E = ENCHANTS[en.id]; if (!E) continue; const fx = E.lv(en.lv);
    for (const [k, v] of Object.entries(fx)) { if (k === 'stat') continue; if (k === 'conv') A.conv.push(...v); else if (k === 'procs') A.procs.push(...v.map((p) => ({ ...p, key: `${it.id}:${en.id}` }))); else A[k] += v; } }
  return A;
}

/* ====================================================================== engine */
export function installEnchants(Game, KX) {
  const P = Game.prototype, { item, rand } = KX;
  P.en = function () { const eq = this.char.eq, key = eq.join('|'); if (this._enK !== key) { this._enK = key; this._en = aggregate(eq.map((id) => item(id))); this.enS ||= { cd: {}, buffs: [], spirits: [], golems: [], hot: null, mot: null, shardT: 0, spiritT: 0, lastCombat: -99 }; } return this._en; };
  /** Gear bonus totals (what "Bonus X" means in relative and conversion enchantments). */
  P.gearBonus = function () { const g = { atk: 0, def: 0, dex: 0, mp: 0, hp: 0, spd: 0, vit: 0, wis: 0 }; for (const id of this.char.eq) { const it = item(id); if (!it) continue; for (const src of [it.bonus, it.ubonus]) if (src) for (const k in src) if (k in g) g[k] += src[k]; } return g; };
  P.enStats = function (s) { const E = this.en(), gb = this.gearBonus(); for (const [f, t, r] of E.conv) s[t] += Math.max(0, gb[f]) * r; };
  P.enBuffs = function () { const S = this.enS; if (!S) return null; return S.buffs; };
  const proc = (g, trig, ctx = {}) => { const E = g.en(), S = g.enS, p = g.p, s = g.stats();
    for (const q of E.procs) { if (q.trig !== trig) continue; if ((S.cd[q.key] || 0) > g.t) continue; if (q.belowHp && p.hp > s.hp * q.belowHp) continue; if (q.below && q.kind === 'heal' && p.hp > s.hp * q.below) continue; if (q.below && q.kind === 'magic' && p.mp > s.mp * q.below) continue; if (q.belowMp && p.mp > s.mp * q.belowMp) continue;
      if (Math.random() >= q.chance) continue; S.cd[q.key] = g.t + q.cd;
      if (q.kind === 'stat') { S.buffs.push({ stat: q.stat, v: q.v, t: q.dur }); g.ebv = (g.ebv || 0) + 1; g.text(p.x, p.y - 1.2, `+${q.v} ${UP[q.stat]}`, '#9fe0ff'); }
      else if (q.kind === 'heal') { p.hp = Math.min(s.hp, p.hp + q.v); g.text(p.x, p.y - 1.2, `+${q.v}`, '#7bdc7b'); }
      else if (q.kind === 'magic') { p.mp = Math.min(s.mp, p.mp + q.v); g.text(p.x, p.y - 1.2, `+${q.v} MP`, '#7ab8ff'); }
      else if (q.kind === 'status') { p.st[q.st] = Math.max(p.st[q.st] || 0, q.dur); g.text(p.x, p.y - 1.2, q.st, '#ffd34d'); }
      else if (q.kind === 'retal') { const t = nearest(g, p.x, p.y, 10); const a = t ? Math.atan2(t.y - p.y, t.x - p.x) : g.aimAngle(); const sh = g.addShot(p.x, p.y, Math.cos(a) * 14, Math.sin(a) * 14, a, q.v, 0.7, 3, '#ff8a4a', 'orb', 'retal'); if (sh) sh.ap = true; g.burst(p.x, p.y, '#ff8a4a', 10, 4); }
      else if (q.kind === 'hot') { S.hot = { v: q.v, t: q.dur }; p.st.healing = Math.max(p.st.healing, q.dur); }
      else if (q.kind === 'mot') { S.mot = { v: q.v, t: q.dur }; p.st.energized = Math.max(p.st.energized, q.dur); }
      else if (q.kind === 'frost') { S.buffs.push({ stat: 'def', v: q.v, t: q.dur }); g.ebv = (g.ebv || 0) + 1; p.st.armored = Math.max(p.st.armored, q.dur); g.text(p.x, p.y - 1.2, 'Frost Barrier', '#bfe8ff'); }
      else if (q.kind === 'golem') { S.golems.push({ x: p.x - 1, y: p.y + 0.5, t: q.dur, hitT: 0 }); g.burst(p.x, p.y, '#e8f4ff', 16, 4); g.text(p.x, p.y - 1.2, 'Snow Golem!', '#e8f4ff'); } } };
  const nearest = (g, x, y, r) => { let best = null, bd = r * r; for (const e of g.enemies) { if (e.dead) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; best = e; } } return best; };
  P.enShoot = function (ang) { const E = this.en(), S = this.enS, p = this.p; S.lastCombat = this.t; proc(this, 'shoot');
    if (E.spirits && this.t >= S.spiritT && Math.random() < 0.1) { S.spiritT = this.t + 0.4; S.spirits.push({ x: p.x, y: p.y, t: 5, hitT: 0, ph: rand(0, 6.28) }); }
    if (E.shards && this.t >= S.shardT) { S.shardT = this.t + 0.4; for (const o of [-0.18, 0.18]) { const a = ang + o, sh = this.addShot(p.x, p.y, Math.cos(a) * 13, Math.sin(a) * 13, a, 35, 0.55, 99, '#bfe8ff', 'arrow', 'shard'); if (sh) sh.ap = true; } } };
  P.enAbility = function () { this.enS && (this.enS.lastCombat = this.t); proc(this, 'ability'); };
  P.enHurt = function (d) { const S = this.enS; if (S) S.lastCombat = this.t; if (d >= 20) proc(this, 'hit'); };
  P.enTick = function (dt) {
    const E = this.en(), S = this.enS, p = this.p, s = this.stats(), out = this.t - S.lastCombat > 4 ? 2 : 1;
    if (E.lregen || E.lregenPct) p.hp = Math.min(s.hp, p.hp + (E.lregen + E.lregenPct * s.hp) * out * dt);
    if (E.mregen || E.mregenPct) p.mp = Math.min(s.mp, p.mp + (E.mregen + E.mregenPct * s.mp) * out * dt);
    if (S.hot) { p.hp = Math.min(s.hp, p.hp + S.hot.v * dt); if ((S.hot.t -= dt) <= 0) S.hot = null; }
    if (S.mot) { p.mp = Math.min(s.mp, p.mp + S.mot.v * dt); if ((S.mot.t -= dt) <= 0) S.mot = null; }
    if (S.buffs.length) { for (const b of S.buffs) b.t -= dt; const n = S.buffs.length; S.buffs = S.buffs.filter((b) => b.t > 0); if (S.buffs.length !== n) this.ebv = (this.ebv || 0) + 1; }
    const sp = 1 + E.summon * 0.1;
    for (const q of S.spirits) { q.t -= dt; q.ph += dt * 3; const t = nearest(this, q.x, q.y, 7); const tx = t ? t.x : p.x + Math.cos(q.ph) * 1.5, ty = t ? t.y - 0.3 : p.y + Math.sin(q.ph) * 1.5; q.x += (tx - q.x) * Math.min(1, dt * 3); q.y += (ty - q.y) * Math.min(1, dt * 3);
      if (t && Math.hypot(t.x - q.x, t.y - q.y) < 1.2) { q.hitT -= dt; if (q.hitT <= 0) { q.hitT = 0.25; this.damageEnemy(t, 150 * 0.25 * sp, false); } }
      if (this.fx.length < 300) this.addFx(q.x + rand(-0.2, 0.2), q.y + rand(-0.2, 0.2), 0, -0.6, 0.35, Math.random() < 0.5 ? '#7a4aa8' : '#c8a0ff', 5); }
    S.spirits = S.spirits.filter((q) => q.t > 0);
    for (const q of S.golems) { q.t -= dt; const t = nearest(this, q.x, q.y, 5); const tx = t ? t.x : p.x - 1.2, ty = t ? t.y : p.y + 0.6; const d = Math.hypot(tx - q.x, ty - q.y); if (d > 0.9) { q.x += ((tx - q.x) / d) * Math.min(d, 5 * dt); q.y += ((ty - q.y) / d) * Math.min(d, 5 * dt); }
      if (t && d < 1.6) { q.hitT -= dt; if (q.hitT <= 0) { q.hitT = 0.5; this.damageEnemy(t, 60 * sp * this.am(), false); t.slow = Math.max(t.slow || 0, 2); this.burst(t.x, t.y, '#e8f4ff', 6, 3); } }
      if (this.fx.length < 300 && Math.random() < 0.5) this.addFx(q.x + rand(-0.4, 0.4), q.y + rand(-0.5, 0), 0, 0, 0.2, '#f4faff', 7); }
    S.golems = S.golems.filter((q) => q.t > 0);
  };
  /** Draw summons on top of the world. */
  P.enDraw = function (ctx, at) { const S = this.enS; if (!S) return;
    for (const q of S.spirits) at(q.x, q.y, () => { ctx.globalAlpha = Math.min(1, q.t * 2) * 0.85; ctx.fillStyle = '#3a1a5a'; ctx.beginPath(); ctx.arc(0, -10, 9, Math.PI, 0); ctx.lineTo(9, 4); for (let k = 0; k < 4; k++) ctx.lineTo(9 - (k + 1) * 4.5, k % 2 ? 4 : 0); ctx.fill(); ctx.fillStyle = '#ff6aff'; ctx.fillRect(-5, -12, 3, 3); ctx.fillRect(2, -12, 3, 3); ctx.globalAlpha = 1; });
    for (const q of S.golems) at(q.x, q.y, () => { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 0, 12, 4, 0, 0, 6.28); ctx.fill(); for (const [y, r] of [[-8, 10], [-22, 8], [-33, 6]]) { ctx.fillStyle = '#1a2030'; ctx.beginPath(); ctx.arc(0, y, r + 1.5, 0, 6.28); ctx.fill(); ctx.fillStyle = '#f4faff'; ctx.beginPath(); ctx.arc(0, y, r, 0, 6.28); ctx.fill(); } ctx.fillStyle = '#1a2030'; ctx.fillRect(-3, -35, 2, 2); ctx.fillRect(2, -35, 2, 2); ctx.fillStyle = '#ff8a3a'; ctx.fillRect(-1, -33, 4, 2); });
  };
}
