import React, { useEffect, useRef } from 'react';
import { item, TIER_COLORS, DUNGEONS, RARITY } from '../game/data.js';
import { itemIcon } from '../game/sprites.js';
import { showTip, moveTip, hideTip, tipOwner } from './tooltip.js';
import { scaleStat, scaleDesc, SCALE } from '../game/uniques.js';
import { enchantName, enchantText, ENCHANTS } from '../game/enchants.js';
import { enchantIcon } from '../game/enchicons.js';

export const r2 = (n) => (typeof n === 'number' ? Math.round(n * 100) / 100 : n); // UI numbers: at most two decimals
const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const EQUIP = ['weapon', 'ability', 'armor', 'ring'];

const cap = (t) => (t ? t[0].toUpperCase() + t.slice(1) : '');
const typeName = (it) => it.kind === 'weapon' ? cap(it.wt) : it.kind === 'ability' ? cap(it.ab) : it.kind === 'armor' ? `${cap(it.at === 'heavy' ? 'heavy armor' : it.at)}` : it.kind === 'ring' ? 'Ring' : it.kind === 'egg' ? 'Pet egg' : it.kind === 'potion' ? 'Stat potion' : 'Consumable';
const statRows = (it) => {
  if (it.kind === 'weapon') return [['Damage', `${it.dmg[0]}–${it.dmg[1]}${it.shots > 1 ? ` ×${it.shots}` : ''}`], ['Range', it.range.toFixed(1)], ['Rate', `×${it.rate}`], it.pierce > 1 ? ['Pierce', 'Yes'] : null].filter(Boolean);
  if (it.kind === 'ability') return [['MP cost', it.mp]];
  return [];
};
const useText = (it) => ({ consumable: 'Double-click to drink (+100).', potion: 'Double-click to drink: permanent stat boost.', egg: 'Double-click in the Nexus to hatch.' })[it.kind] || '';
/** Split a unique's text into its named effects: "Name: text" lines become { name, text }. */
const effects = (desc) => String(desc || '').split('\n').map((l) => { const k = l.indexOf(': '); return k > 0 && k < 32 ? { name: l.slice(0, k), text: l.slice(k + 2) } : { name: '', text: l }; });

/** Plain-text lines for an item (first line is the name). */
export function describe(id) {
  const it = item(id); if (!it) return '';
  const L = [it.name, `${it.unique ? 'Unique ' : ''}${typeName(it)}${it.tier != null && !it.unique ? `, tier ${it.tier}` : ''}`];
  for (const [k, v] of statRows(it)) L.push(`${k} ${v}`);
  if (it.kind === 'ability' && !it.unique) L.push(it.desc);
  if (EQUIP.includes(it.kind) && it.bonus) L.push(Object.entries(it.bonus).filter(([, v]) => v).map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${k.toUpperCase()}`).join('  '));
  for (const en of it.ench || []) L.push(`${enchantName(en)}: ${enchantText(en)}`);
  if (it.unique) L.push(it.desc); else if (EQUIP.includes(it.kind)) L.push(it.rarity ? `${RARITY[it.rarity].name} (${RARITY[it.rarity].slots} enchant slots)` : 'Unslotted');
  L.push(useText(it)); if (it.src) L.push(`Set: ${DUNGEONS[it.src]?.name || 'Realm set pieces'}`);
  return L.filter(Boolean).join('\n');
}
/** Tooltip HTML, laid out in sections: header, stat grid, bonus chips, effect blocks, footer. */
export function tipHtml(id, g) {
  const it = item(id); if (!it) return '';
  const col = it.unique ? '#ffd34d' : it.rarity ? RARITY[it.rarity].color : TIER_COLORS[it.tier ?? 0];
  const sub = [it.unique ? `${it.rarity ? `${RARITY[it.rarity].name} ` : ''}Unique` : it.rarity ? RARITY[it.rarity].name : '', typeName(it), !it.unique && it.tier != null && EQUIP.includes(it.kind) ? `T${it.tier}` : ''].filter(Boolean).join(' · ');
  const out = [`<div class="tt" style="--tc:${col}"><header class="tt__head"><b>${esc(it.name)}</b><span>${esc(sub)}</span></header>`];
  const rows = statRows(it); if (rows.length) out.push(`<dl class="tt__stats">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`);
  const bonus = EQUIP.includes(it.kind) && it.bonus ? Object.entries(it.bonus).filter(([, v]) => v) : [];
  if (bonus.length) out.push(`<div class="tt__chips">${bonus.map(([k, v]) => `<span class="${v < 0 ? 'neg' : ''}">${v > 0 ? '+' : ''}${r2(v)} ${k.toUpperCase()}</span>`).join('')}</div>`);
  if (it.kind === 'ability' && !it.unique) out.push(`<p class="tt__text">${esc(it.desc)}</p>`);
  if (it.unique) { const live = g?.stats && it.tpl ? scaleDesc(it.fx, it.tpl, g.stats(), g.am ? g.am() : 1, true) : it.desc; for (const f of effects(live)) out.push(`<div class="tt__fx">${f.name ? `<b>${esc(f.name)}</b>` : ''}<p>${esc(f.text).replace(/\u0001/g, '<em class="tt__v">').replace(/\u0002/g, '</em>')}</p></div>`); }
  if (it.ench?.length) out.push(`<section class="tt__ench"><h4>Enchantments</h4>${it.ench.map((en) => `<div class="ench-row ${ENCHANTS[en.id]?.unique ? 'u' : ''}"><img class="ench-row__icon" src="${enchantIcon(en.id)}" alt=""><b>${esc(enchantName(en))}</b><span>${esc(enchantText(en))}</span></div>`).join('')}</section>`); // enchantments sit in their own section, after the unique effect
  const use = useText(it); if (use) out.push(`<p class="tt__text">${use}</p>`);
  const foot = [];
  if (it.unique && SCALE[it.fx]) { const st = scaleStat(it.fx), me = g?.stats ? g.stats()[SCALE[it.fx].stat] : null; foot.push(`Scales with ${st}${me != null ? ` · yours ${r2(me)}` : ''}`); }
  if (EQUIP.includes(it.kind) && (!it.unique || it.rarity)) foot.push(it.rarity ? `${RARITY[it.rarity].slots} enchant slot${RARITY[it.rarity].slots > 1 ? 's' : ''}` : 'Unslotted');
  if (it.src) { const n = g?.char ? g.char.eq.filter((x) => item(x)?.src === it.src).length : 0; foot.push(`Set: ${esc(DUNGEONS[it.src]?.name || 'Realm set pieces')}${n ? ` (${n}/4 equipped${n >= 2 ? ', bonus active' : ''})` : ''}`); } // set progress lives in the tooltip
  if (foot.length) out.push(`<footer class="tt__foot">${foot.map((f) => `<span>${f}</span>`).join('')}</footer>`);
  if (it.source) out.push(`<p class="tt__source">Source: ${esc(it.source)}</p>`); // what the item was inspired by
  return out.join('') + '</div>';
}
export const tipProps = (id) => (id ? { onMouseEnter: (e) => showTip(tipHtml(id), e), onMouseMove: moveTip, onMouseLeave: () => hideTip() } : { onMouseLeave: () => hideTip() });

const EQ_LABEL = ['weapon', 'ability', 'armor', 'ring'];
/** Click shortcuts: bag slot -> inventory (potions go to the belt), shift-click moves between inventory and vault. */
function quick(g, e, z, i) {
  if (z === 'bag') g.takeBag(i);
  else if (e.shiftKey && g.panel === 'vault') {
    if (z === 'inv') { const f = g.save.vault.findIndex((x) => !x); if (f >= 0) g.move({ z, i }, { z: 'vault', i: f }); }
    else if (z === 'vault') { const f = g.char.inv.findIndex((x) => !x); if (f >= 0) g.move({ z, i }, { z: 'inv', i: f }); }
  }
}
/** Memoised: a slot re-renders only when the item id (or stack count) in it changes. */
const Slot = React.memo(function Slot({ g, z, i, id, n, label }) {
  const it = item(id), me = useRef(null);
  if (!me.current) me.current = {};
  // if this slot owns the tooltip and its item changes (drunk, equipped, moved), refresh or close the tooltip
  useEffect(() => { if (tipOwner() === me.current) { if (id) showTip(tipHtml(id, g), null, me.current); else hideTip(me.current); } }, [id]);
  useEffect(() => () => hideTip(me.current), []);
  const drag = (e) => { hideTip(); g.keys.clear(); g.mouse.down = false; e.dataTransfer.setData('text/plain', JSON.stringify({ z, i })); e.dataTransfer.effectAllowed = 'move'; };
  const drop = (e) => { e.preventDefault(); e.stopPropagation(); try { g.move(JSON.parse(e.dataTransfer.getData('text/plain')), { z, i }); } catch { /* ignore */ } };
  return (
    <div
      className={`slot slot--${z}`}
      style={it ? { '--tier': it.rarity ? RARITY[it.rarity].color : TIER_COLORS[it.tier ?? 3] } : undefined}
      data-filled={!!it}
      data-unique={!!it?.unique}
      draggable={!!id}
      onMouseEnter={(e) => id && showTip(tipHtml(id, g), e, me.current)}
      onMouseMove={moveTip}
      onMouseLeave={() => hideTip()}
      onDragStart={drag}
      onDragOver={(e) => e.preventDefault()}
      onDrop={drop}
      onDoubleClick={() => g.useItem(i, z)}
      onClick={(e) => quick(g, e, z, i)}
    >
      {it ? <img src={itemIcon(id)} alt={it.name} draggable={false} /> : null}
      {!it && (z === 'eq' || z === 'belt') ? <span className="slot__ghost">{z === 'eq' ? EQ_LABEL[i] : label}</span> : null}
      {z === 'belt' && n > 0 ? <i className="slot__n">{n}</i> : null}
      {it?.rarity ? <span className="pips" style={{ '--pc': RARITY[it.rarity].color }}>{Array.from({ length: it.rarity }, (_, k) => <b key={k} />)}</span> : null}
    </div>
  );
});
export default Slot;
