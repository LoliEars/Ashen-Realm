// Instant tooltip: one fixed element updated imperatively (no React state, no browser title-delay).
// It remembers which slot owns it so a slot whose item changes or disappears can refresh or close it.
let el = null, owner = null, lx = 0, ly = 0;
export const setTipEl = (n) => { el = n; };
function place() {
  if (!el) return;
  const w = el.offsetWidth, h = el.offsetHeight; let x = lx + 16, y = ly + 14;
  if (x + w > innerWidth - 8) x = lx - w - 16; if (y + h > innerHeight - 8) y = innerHeight - h - 8;
  el.style.transform = `translate(${Math.max(4, x)}px, ${Math.max(4, y)}px)`;
}
export function moveTip(e) { lx = e.clientX; ly = e.clientY; place(); }
export function showTip(html, e, who = null) { if (!el) return; owner = who; el.innerHTML = html; el.style.display = 'block'; if (e) { lx = e.clientX; ly = e.clientY; } place(); }
export function hideTip(who) { if (!el || (who !== undefined && who !== owner)) return; el.style.display = 'none'; owner = null; }
export const tipOwner = () => owner;
if (typeof addEventListener !== 'undefined') addEventListener('blur', () => hideTip());
