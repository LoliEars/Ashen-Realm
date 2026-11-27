// Hover cards for the character screen and the Hall of Heroes: a saved character's summary, and a class overview.
// They use the item tooltip's layout (.tt), so they share its fixed width and scrolling.
import { CLASSES, PASSIVES, STATS, STAT_LABEL, STAT_MAX, item } from '../game/data.js';

const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const SLOT = ['Weapon', 'Ability', 'Armor', 'Ring'];
const KIND = { leather: 'Leather Armor', robe: 'Robe', heavy: 'Heavy Armor' };
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const abName = (ab) => ({ helm: 'Helmet' })[ab] || cap(ab);
export const abilityLabel = abName;

/** A saved character: level, stats against their caps, gear, passive and record. */
export function charTipHtml(save, c) {
  const C = CLASSES[c.cls]; if (!C) return '';
  const maxed = STATS.filter((k) => c.base[k] >= STAT_MAX[k]).length, pet = save.pets?.find((q) => q.id === c.petId);
  const out = [`<div class="tt" style="--tc:${C.trim}"><header class="tt__head"><b>${esc(C.name)}</b><span>Level ${c.lvl} · ${maxed}/8 stats maxed</span></header>`];
  out.push(`<dl class="tt__stats tt__stats--four">${STATS.map((k) => `<dt>${STAT_LABEL[k]}</dt><dd${c.base[k] >= STAT_MAX[k] ? ' class="is-max"' : ''}>${Math.round(c.base[k])}<small>/${STAT_MAX[k]}</small></dd>`).join('')}</dl>`);
  out.push(`<div class="tt__fx"><b>Gear</b><p>${c.eq.map((id, i) => `${SLOT[i]}: ${id ? esc(item(id)?.name || '?') : '<i>empty</i>'}`).join('<br>')}</p></div>`);
  const P = PASSIVES[c.cls]; if (P) out.push(`<div class="tt__fx"><b>Passive: ${esc(P[0])}</b><p>${esc(P[1])}</p></div>`);
  const foot = [`${c.kills || 0} kills`, `${c.inv.filter(Boolean).length}/${c.inv.length} bag slots used`];
  if (c.packs) foot.push(`${c.packs} backpack${c.packs > 1 ? 's' : ''}`); if (pet) foot.push(`Pet: ${esc(pet.name || 'pet')}`);
  out.push(`<footer class="tt__foot">${foot.map((f) => `<span>${f}</span>`).join('')}</footer>`);
  return out.join('') + '</div>';
}

/** A class: its role, gear families, ability, passive and starting stats. */
export function classTipHtml(save, id) {
  const C = CLASSES[id]; if (!C) return '';
  const ab = item(`a:${C.ability}:0`);
  const out = [`<div class="tt" style="--tc:${C.trim}"><header class="tt__head"><b>${esc(C.name)}</b><span>${cap(C.weapon)} · ${abName(C.ability)} · ${KIND[C.armor]}</span></header>`];
  out.push(`<p class="tt__text">${esc(C.desc)}</p>`);
  out.push(`<div class="tt__fx"><b>Ability: ${esc(abName(C.ability))}</b><p>${esc(ab?.desc || '')}</p></div>`);
  out.push(`<div class="tt__fx"><b>Passive: ${esc(PASSIVES[id][0])}</b><p>${esc(PASSIVES[id][1])}</p></div>`);
  out.push(`<dl class="tt__stats tt__stats--four">${STATS.map((k, i) => `<dt>${STAT_LABEL[k]}</dt><dd>${C.base[i]}</dd>`).join('')}</dl>`);
  return out.join('') + '</div>';
}
