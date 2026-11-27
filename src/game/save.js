import { CLASSES, CLASS_MOVED, migrateItem, startingKit, canEquip } from './data.js';
const KEY = 'ashen-realm-save-v1';
/** The vault is one flat list of slots (64 to start; buy more rows of 8 at the Merchant). */
export const blankVault = () => Array(64).fill(null);
/** Old saves kept 8 chests of 8: flatten them into one list. */
export const flatVault = (v) => (Array.isArray(v) && Array.isArray(v[0]) ? v.flat() : Array.isArray(v) ? v : blankVault());
export const defaultSave = () => ({ chars: [], vault: blankVault(), pets: [], graveyard: [], fame: 0, gold: 0, famePool: 0, skins: [], extraSlots: 0, best: {}, quests: [], guild: null, nextId: 1, nextPet: 1 });
export function loadSave() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (!s) return defaultSave(); const out = { ...defaultSave(), ...s }; out.vault = flatVault(out.vault); return migrateSave(out); } catch { return defaultSave(); }
}
export function writeSave(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full or blocked */ } }
export function resetSave() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } return defaultSave(); }
/**
 * Retired classes and item families. Berserkers become Warriors and Wardens Samurai; axes turn into swords, spears into
 * katanas and war runes into helms. Gear the new class cannot wear moves to the inventory (or the vault) and the slot
 * gets that class's starting item instead.
 */
export function migrateSave(s) {
  const fix = (L) => { if (Array.isArray(L)) for (let i = 0; i < L.length; i++) L[i] = migrateItem(L[i]); };
  fix(s.vault);
  for (const c of s.chars || []) {
    fix(c.eq); fix(c.inv);
    const to = CLASS_MOVED[c.cls]; if (to) { s.best = s.best || {}; s.best[to] = Math.max(s.best[to] || 0, s.best[c.cls] || 0); c.cls = to; }
    if (!CLASSES[c.cls]) c.cls = 'warrior';
    if (c.cls === 'pyromancer' && /^a:spell:\d/.test(c.eq[1] || '')) c.eq[1] = c.eq[1].replace(/^a:spell:/, 'a:core:'); // the pyromancer's spell became the core, same tier
    const kit = startingKit(c.cls);
    for (let i = 0; i < 3; i++) { const id = c.eq[i]; if (!id || canEquip(i, id, c.cls)) continue;
      let k = c.inv.indexOf(null); if (k >= 0) c.inv[k] = id; else { k = s.vault.indexOf(null); if (k >= 0) s.vault[k] = id; }
      c.eq[i] = kit[i]; }
  }
  for (const d of s.graveyard || []) { if (CLASS_MOVED[d.cls]) d.cls = CLASS_MOVED[d.cls]; if (!CLASSES[d.cls]) d.cls = 'warrior'; }
  return s;
}
