import React, { useEffect, useRef, useState } from 'react';
import Slot from './Slot.jsx';
import { CLASSES, PASSIVES, RARITY, SKINS, KEY_DUNGEONS, keyPrice, STATS, STAT_LABEL, STAT_MAX, PET_ABILITIES, EGG_RARITY, EGG_COLORS, GUILD_RANKS, UNIQUES, DUNGEONS, ENEMIES, DUNGEON_SOURCES, UNIQUE_BY_SRC, SET_BONUS, DUNGEON_SOURCE_IDS, REGIONS, spawnInfo, anyPortalMobs, item } from '../game/data.js';
import { itemIcon, enemySprite, portalSprite, spriteURL, beaconSprite, playerSprite } from '../game/sprites.js';
import { showTip, moveTip, hideTip } from './tooltip.js';
import { tipHtml, r2 } from './Slot.jsx';
import { enchantName, enchantText, rerollCost, ENCHANTS } from '../game/enchants.js';
import { newCharacter } from '../game/engine.js';
import { enchantIcon } from '../game/enchicons.js';
/** A padlock, closed when locked. */
const LockIcon = ({ on }) => (<svg width="16" height="18" viewBox="0 0 16 18" aria-hidden="true"><path d={on ? 'M4 8V5a4 4 0 0 1 8 0v3' : 'M4 8V5a4 4 0 0 1 8 0'} fill="none" stroke="currentColor" strokeWidth="2" /><rect x="2" y="8" width="12" height="9" rx="1" fill="currentColor" /><rect x="7" y="11" width="2" height="3" fill="#0d0a12" /></svg>);
import { tipProps } from './Slot.jsx';
import { petSprite } from '../game/sprites.js';
import { mimicArt } from '../game/treasure.js';
const mimicURL = () => mimicArt(-1).toDataURL();
import { charTipHtml, classTipHtml } from './heroTips.js';

const iconCache = {};
const petIcon = (sp) => (iconCache[sp] ??= petSprite(sp).toDataURL());

export function Stats({ g }) {
  const s = g.stats(), b = g.char.base;
  return (
    <div className="stats">
      {STATS.map((k) => (
        <div key={k} className={`stats__row ${b[k] >= STAT_MAX[k] ? 'is-max' : ''}`}>
          <span>{STAT_LABEL[k]}</span>
          <b>{r2(s[k])}{s[k] > b[k] && <i> +{r2(s[k] - b[k])}</i>}</b>
        </div>
      ))}
    </div>
  );
}

export function Inventory({ g }) {
  return (
    <div className="inv">
      <div className="inv__eq">{[0, 1, 2, 3].map((i) => <Slot key={i} g={g} z="eq" i={i} id={g.char.eq[i]} />)}</div>
      <div className="inv__grid">{Array.from({ length: g.char.inv.length }, (_, i) => <Slot key={i} g={g} z="inv" i={i} id={g.char.inv[i]} />)}</div>
      <div className="inv__belt">
        <Slot g={g} z="belt" i={0} id={g.char.pots.hp > 0 ? 'c:hp' : null} n={g.char.pots.hp} label="V" />
        <Slot g={g} z="belt" i={1} id={g.char.pots.mp > 0 ? 'c:mp' : null} n={g.char.pots.mp} label="B" />
        <span>V health, B mana</span>
      </div>
      {/* the bag area is always reserved under the inventory, so standing on a bag never shifts the layout */}
      {g.nearBag && <div className="inv__bag" style={{ '--bag': g.nearBag.color }}>
        <header>Loot bag <button onClick={() => g.pickupAll()}>Take all</button></header>
        <div className="inv__grid">{Array.from({ length: 8 }, (_, k) => <Slot key={k} g={g} z="bag" i={k} id={g.nearBag.items[k]} />)}</div>
      </div>}
    </div>
  );
}

export function Vault({ g }) {
  const V = g.save.vault, used = V.filter(Boolean).length;
  return (
    <section className="modal vault">
      <header><h2>Vault <small>{used}/{V.length}</small></h2><button className="x" onClick={() => g.closePanel()}>Close</button></header>
      <div className="vault__scroll"><div className="vault__grid">{V.map((id, i) => <Slot key={i} g={g} z="vault" i={i} id={id} />)}</div></div>
      <p className="hint">Drag items between the vault and your inventory, or shift-click to move one. Vault items survive death. Buy more room at the Merchant.</p>
    </section>
  );
}

export function Pets({ g }) {
  const pets = g.save.pets;
  const drop = (pet) => (e) => { e.preventDefault(); try { g.feedPet(pet.id, JSON.parse(e.dataTransfer.getData('text/plain'))); } catch { /* ignore */ } };
  return (
    <section className="modal pets">
      <header><h2>Pet Yard</h2><button className="x" onClick={() => g.closePanel()}>Close</button></header>
      <p className="hint">Drag any item onto a pet to feed it. Higher-tier items give more experience. Double-click an egg in your inventory to hatch it.</p>
      <div className="pets__list">
        {!pets.length && <p className="empty">No pets yet. Bosses and rare monsters carry eggs.</p>}
        {pets.map((p) => (
          <article key={p.id} className={`pet ${g.char.petId === p.id ? 'is-active' : ''}`} onDragOver={(e) => e.preventDefault()} onDrop={drop(p)} style={{ '--rar': EGG_COLORS[p.tier] }}>
            <button className={`pet__fav ${g.save.favPet === p.id ? 'on' : ''}`} title={g.save.favPet === p.id ? 'Favorite: new characters start with this pet' : 'Make favorite: new characters start with this pet'} aria-label="Favorite" onClick={() => g.favPet(p.id)}>{g.save.favPet === p.id ? '★' : '☆'}</button>
            <img src={petIcon(p.sp)} alt="" />
            <div className="pet__body">
              <h3>{p.name} <small>{EGG_RARITY[p.tier]}, level {p.lvl}</small></h3>
              <div className="bar"><i style={{ width: `${p.lvl >= 30 ? 100 : (p.xp / (30 + p.lvl * p.lvl * 6)) * 100}%` }} /></div>
              <ul className="pet__abs">{p.ab.filter((a) => PET_ABILITIES[a]).map((a) => { const A = PET_ABILITIES[a]; return <li key={a}><b>{A.name}</b><span>{A.desc}</span><em>Lv {p.lvl}: {A.info(A.at(p.lvl))}</em></li>; })}</ul>
            </div>
            <div className="pet__act">
              <button onClick={() => g.setPet(g.char.petId === p.id ? null : p.id)}>{g.char.petId === p.id ? 'Dismiss' : 'Follow me'}</button>
              <button className="danger" onClick={() => confirm(`Release ${p.name}?`) && g.releasePet(p.id)}>Release</button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function Row({ id, children, price }) {
  const it = item(id);
  return (
    <div className="row">
      <img src={itemIcon(id)} alt="" {...tipProps(id)} /><span className="row__name">{it.name}</span>{price != null && <b className="gold">{price}g</b>}{children}
    </div>
  );
}

const SHOP_TABS = [['wares', 'Wares'], ['keys', 'Dungeon Keys'], ['skins', 'Skins'], ['upgrades', 'Upgrades']];
/** The Merchant, in tabs: wares (today's stock), dungeon keys, skins and account upgrades. Selling works from any tab. */
export function Shop({ g }) {
  const [tab, setTab] = useState(g.shopTab || 'wares'), go = (t) => { g.shopTab = t; setTab(t); }, [q, setQ] = useState('');
  const drop = (e) => { e.preventDefault(); try { g.sell(JSON.parse(e.dataTransfer.getData('text/plain'))); } catch { /* ignore */ } };
  const owned = g.save.skins || [], stock = g.stock.map((s, i) => ({ ...s, i })).filter((s) => !s.sold), skins = Object.entries(SKINS).filter(([, k]) => k.gold);
  const keys = KEY_DUNGEONS().filter((d) => !q || DUNGEONS[d].name.toLowerCase().includes(q.toLowerCase()));
  const count = { wares: stock.length, keys: KEY_DUNGEONS().length, skins: skins.filter(([id]) => !owned.includes(id)).length, upgrades: 1 + ((g.char.packs || 0) < 2 ? 1 : 0) + (g.slotsLeft() > 0 ? 1 : 0) };
  return (
    <section className="modal shop">
      <header><h2>Merchant</h2><span className="gold">{g.save.gold}g</span><button className="x" onClick={() => g.closePanel()}>Close</button></header>
      <nav className="shop__tabs">{SHOP_TABS.map(([k, label]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => go(k)}>{label}<small>{count[k]}</small></button>)}</nav>
      <div className="shop__page">
        {tab === 'wares' && (stock.length ? <div className="list">{stock.map((s) => <Row key={s.i} id={s.id} price={s.price}><button disabled={g.save.gold < s.price} onClick={() => g.buy(s.i)}>Buy</button></Row>)}</div> : <p className="empty">Sold out. Stock refreshes every time you return to the Nexus.</p>)}
        {tab === 'keys' && (<>
          <input className="shop__search" placeholder="Find a dungeon…" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="shop__keys">{keys.map((d) => { const price = Math.round(keyPrice(d) * (1 - g.perks().disc)); return (
            <article key={d} className="keycard" style={{ '--kc': DUNGEONS[d].color }}>
              <img src={itemIcon(`key:${d}`)} alt="" {...tipProps(`key:${d}`)} /><span>{DUNGEONS[d].name}</span><button disabled={g.save.gold < price} onClick={() => g.buyKey(d)}>{price}g</button>
            </article>); })}</div>
        </>)}
        {tab === 'skins' && <div className="skins">{skins.map(([id, k]) => { const own = owned.includes(id); return (
          <article key={id} className="skin"><img src={skinFace(g.cls, id)} alt="" /><span>{k.name}</span><button disabled={own || g.save.gold < k.gold} onClick={() => g.buySkin(id)}>{own ? 'Owned' : `${k.gold}g`}</button></article>
        ); })}</div>}
        {tab === 'upgrades' && (<div className="upgrades">
          <article className="upgrade">
            <div className="upgrade__icon upgrade__icon--vault" aria-hidden="true" />
            <div className="upgrade__body"><h3>Vault Expansion</h3><p>Adds a row of 8 slots to your account vault. Every character shares the vault, and it survives death.</p><small>Now {g.save.vault.length} slots, {g.save.vault.length + 8} after this purchase</small></div>
            <button disabled={g.save.gold < g.vaultCost()} onClick={() => g.buyVaultRow()}>{g.vaultCost()}g</button>
          </article>
          <article className={`upgrade ${(g.char.packs || 0) >= 2 ? 'is-done' : ''}`}>
            <div className="upgrade__icon upgrade__icon--pack" aria-hidden="true" />
            <div className="upgrade__body"><h3>Backpack {Math.min(2, (g.char.packs || 0) + 1)} of 2</h3><p>{(g.char.packs || 0) >= 2 ? 'This character already carries both backpacks.' : `Adds ${(g.char.packs || 0) === 0 ? 8 : 4} inventory slots for this character. Backpacks are lost if the character dies.`}</p><small>{g.char.inv.length} inventory slots now</small></div>
            {(g.char.packs || 0) < 2 ? <button disabled={g.save.gold < g.packCost()} onClick={() => g.buyPack()}>{g.packCost()}g</button> : <em>Owned</em>}
          </article>
          <article className={`upgrade ${g.slotsLeft() <= 0 ? 'is-done' : ''}`}>
            <div className="upgrade__icon upgrade__icon--slot" aria-hidden="true" />
            <div className="upgrade__body"><h3>Character Slot</h3><p>{g.slotsLeft() > 0 ? 'Room for one more hero on your account. Create characters at the Hall of Heroes or on the character screen.' : 'Your account already has every character slot.'}</p><small>{g.slotCount()} slots now, up to {g.SLOT_MAX}</small></div>
            {g.slotsLeft() > 0 ? <button disabled={g.save.gold < g.slotCost()} onClick={() => g.buySlot()}>{g.slotCost()}g</button> : <em>Maxed</em>}
          </article>
        </div>)}
      </div>
      <div className="dropzone" onDragOver={(e) => e.preventDefault()} onDrop={drop}>Drop an item here to sell it</div>
      <p className="hint">Guild rank lowers prices and raises gold from kills. Skins belong to your account; wear them at the Wardrobe.</p>
    </section>
  );
}

const faceCache = {};
const skinFace = (cls, id) => (faceCache[cls + ':' + id] ??= playerSprite(cls, id || null).toDataURL());
/** Nexus Wardrobe: wear any skin or dye your account owns (both are sold at the Merchant). */
export function Wardrobe({ g }) {
  const owned = (g.save.skins || []).filter((id) => SKINS[id]), cur = g.char.skin || null;
  return (
    <section className="modal wardrobe">
      <header><h2>Wardrobe</h2><button className="x" onClick={() => g.closePanel()}>Close</button></header>
      <div className="skins">
        {[null, ...owned].map((id) => (
          <article key={id || 'default'} className={`skin ${cur === id ? 'is-on' : ''}`}><img src={skinFace(g.cls, id)} alt="" /><span>{id ? SKINS[id].name : 'Default'}</span>
            <button disabled={cur === id} onClick={() => g.setSkin(id)}>{cur === id ? 'Wearing' : 'Wear'}</button></article>
        ))}
      </div>
      <p className="hint">{owned.length ? 'Skins belong to your account: every character can wear them.' : 'You own no skins yet. Buy skins and dyes at the Merchant.'}</p>
    </section>
  );
}

export function Trade({ g }) {
  const names = { weapon: 'weapon', ability: 'ability item', armor: 'armor', ring: 'ring' };
  return (
    <section className="modal trade">
      <header><h2>Trade Post</h2><button className="x" onClick={() => g.closePanel()}>Close</button></header>
      <p className="hint">Wandering traders swap gear for gear. Offers change every time you return to the Nexus. Unique items cannot be traded.</p>
      <div className="list">
        {g.offers.map((o, i) => (
          <div key={i} className={`offer ${o.done ? 'is-done' : ''}`}>
            <span>Wants a tier {o.tier}+ {names[o.kind]}</span><span className="arrow">gives</span>
            <Row id={o.give}><button disabled={o.done} onClick={() => g.tradeAccept(i)}>{o.done ? 'Done' : 'Trade'}</button></Row>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Quests({ g }) {
  return (
    <section className="modal quests">
      <header><h2>Quest Board</h2><span className="gold">{g.save.gold}g</span><button className="x" onClick={() => g.closePanel()}>Close</button></header>
      <div className="list">
        {g.save.quests.map((q, i) => (
          <div key={i} className="quest">
            <div><h3>{q.name}</h3>
              <div className="bar"><i style={{ width: `${(q.have / q.need) * 100}%` }} /></div>
              <small>{q.have}/{q.need}</small></div>
            {q.reward.chest && DUNGEONS[q.reward.chest] && <img className="quest__chest" src={itemIcon(`qc:${q.reward.chest}`)} alt="" {...tipProps(`qc:${q.reward.chest}`)} />}
            <button disabled={q.have < q.need} onClick={() => g.claimQuest(i)}>Claim</button>
          </div>
        ))}
      </div>
      <p className="hint">Every quest pays a Quest Chest: open it here in the Nexus for that dungeon's boss loot at 1.5x value, plus 1.5x its dust. In the realm, an arrow points at the toughest nearby monster.</p>
    </section>
  );
}

export function Guild({ g }) {
  const gd = g.save.guild, r = g.guildRank(), next = GUILD_RANKS[r + 1], pk = g.perks();
  return (
    <section className="modal guild">
      <header><h2>Guild Hall</h2><button className="x" onClick={() => g.closePanel()}>Close</button></header>
      <label className="field">Guild name
        <input maxLength={24} defaultValue={gd.name} onBlur={(e) => { gd.name = e.target.value.trim() || gd.name; g.persist(); g.ui(); }} onKeyDown={(e) => e.key === 'Enter' && e.target.blur()} />
      </label>
      <p>Rank <b className="gold">{GUILD_RANKS[r].name}</b>, account fame {g.save.fame}{next ? `, next rank at ${next.fame}` : ', top rank reached'}.</p>
      <ul className="perks"><li>+{Math.round((pk.xp - 1) * 100)}% experience</li><li>+{Math.round((pk.gold - 1) * 100)}% gold</li><li>{Math.round(pk.disc * 100)}% shop discount</li></ul>
      <p className="hint">Members: {gd.members.join(', ')}. They chat while you play. Type /guild &lt;name&gt; in chat to rename.</p>
    </section>
  );
}

/** Picture with an instant tooltip (name on hover). */
function Pic({ src, tip, className = '', dim }) {
  return <img className={`pic ${className} ${dim ? 'is-dim' : ''}`} src={src} alt="" onMouseEnter={(e) => showTip(tip, e)} onMouseMove={moveTip} onMouseLeave={() => hideTip()} />;
}
const mobTip = (id) => `<b>${ENEMIES[id].name}</b>${spawnInfo(id).map((l) => `<div>${l}</div>`).join('')}`;
const mobPic = (id, cls) => <Pic key={id} className={cls} src={spriteURL(enemySprite(ENEMIES[id]))} tip={mobTip(id)} />;
/** Where a dungeon's portal comes from: a realm set piece, a realm event (bosses and happenings), or ordinary monsters. */
const srcKind = (id) => {
  if (id === 'any') return 'mob'; const e = ENEMIES[id]; if (!e) return 'event';
  if (e.setpiece || REGIONS.some((r) => r.piece === id)) return 'piece'; if (e.boss) return 'event';
  return spawnInfo(id).some((l) => /^(Roams|Wild)/.test(l)) ? 'mob' : 'event';
};
const ORDER = { piece: 0, event: 1, mob: 2 };
const KINDS = [['piece', 'Set piece'], ['event', 'Realm event'], ['mob', 'Realm enemy'], ['boss', 'Boss'], ['monster', 'Dungeon monster']];
const CODEX_TABS = [['dungeons', 'Dungeons']]; // more tabs can join this list later
/** One outlined picture; the outline colour is its kind (see KINDS), the name shows on hover. */
function KPic({ id, kind, k, n, big }) {
  const pic = id === 'any' ? <Pic src={spriteURL(portalSprite(k))} tip="<b>Any tier 2+ monster</b><div>A rare drop from realm monsters of tier 2 or higher</div>" />
    : <Pic src={spriteURL(enemySprite(ENEMIES[id]))} tip={mobTip(id)} />;
  return <span className={`codex__pic k-${kind} ${big ? 'codex__pic--boss' : ''}`}>{pic}{n ? <b>×{n}</b> : null}</span>;
}
export function Codex({ g }) {
  const [tab, setTab] = useState('dungeons');
  const found = g.save.codex || {}, total = Object.keys(UNIQUES).length, have = Object.keys(found).length;
  const drops = (src) => (
    <div className="picgrid">{(UNIQUE_BY_SRC[src] || []).map((k) => { const id = `u:${k}`; return found[id] ? <Pic key={id} src={itemIcon(id)} tip={tipHtml(id)} className="pic--item" /> : <Pic key={id} src={itemIcon(id)} tip="<b>???</b><div>Not found yet</div>" className="pic--item" dim />; })}</div>
  );
  const count = (src) => { const L = UNIQUE_BY_SRC[src] || []; return <span className="codex__count">{L.filter((u) => found[`u:${u}`]).length}/{L.length} uniques</span>; };
  return (
    <section className="modal codex">
      <header><h2>Codex</h2><span className="gold">{have}/{total} uniques found</span><button className="x" onClick={() => g.closePanel()}>Close</button></header>
      <nav className="codex__tabs">{CODEX_TABS.map(([id, label]) => <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>)}</nav>
      <div className="codex__legend">{KINDS.map(([id, label]) => <span key={id} className={`k-${id}`}><i />{label}</span>)}</div>
      <div className="codex__list">
        {tab === 'dungeons' && Object.entries(DUNGEONS).map(([k, D]) => {
          const raw = DUNGEON_SOURCE_IDS[k] || [], ids = [...new Set(raw.flatMap((id) => (id === 'any' ? anyPortalMobs() : [id])))]; // 'any' shows every tier 2+ realm monster
          return (
            <article key={k} className="codex__card" style={{ '--dc': D.color }}>
              <div className="codex__top">
                <Pic className="pic--portal" src={spriteURL(portalSprite(k))} tip={`<b style="color:${D.color}">${D.name}</b><div>${D.hint}</div>`} />
                <div><h3>{D.name}</h3><p className="codex__hint">{D.hint}</p></div>
                {count(k)}
              </div>
              <dl className="codex__facts2">
                <dt>Opened by</dt>
                <dd><div className="codex__pics">{ids.length ? [...ids].sort((a, b) => ORDER[srcKind(a)] - ORDER[srcKind(b)]).map((id) => <KPic key={id} id={id} kind={srcKind(id)} k={k} />)
                  : <span className={`codex__pic k-event`}><Pic src={spriteURL(portalSprite(k))} tip="<b>Clearing the realm</b><div>Opens when the realm score reaches 100%</div>" /></span>}</div></dd>
                <dt>Inside</dt>
                <dd><div className="codex__pics">
                  {D.keeper && <KPic id={D.keeper} kind="boss" n={2} />}<KPic id={D.boss} kind="boss" big />
                  {!!D.mobs.length && <span className="codex__sep" />}{D.mobs.map((m) => <KPic key={m} id={m} kind="monster" />)}
                </div></dd>
                <dt>Uniques</dt><dd>{drops(k)}</dd>
              </dl>
            </article>
          );
        })}
        {tab === 'dungeons' && (
          <article className="codex__card codex__card--realm">
            <div className="codex__top"><span className="codex__realm" aria-hidden="true" /><div><h3>The realm</h3><p className="codex__hint">Dropped by realm bosses and events.</p></div>{count('realm')}</div>
            <dl className="codex__facts2"><dt>Uniques</dt><dd>{drops('realm')}</dd></dl>
          </article>
        )}
        {tab === 'dungeons' && (
          <article className="codex__card" style={{ '--dc': '#ffd34d' }}>
            <div className="codex__top"><Pic className="pic--portal" src={mimicURL()} tip="<b>Treasure room</b><div>A rare room in any dungeon: in plain sight or behind a cracked wall</div>" /><div><h3>Treasure rooms</h3><p className="codex__hint">About one dungeon in twenty hides one. Look for cracked walls and shoot them.</p></div>{count('treasure')}</div>
            <dl className="codex__facts2"><dt>Inside</dt><dd><div className="codex__pics"><KPic id="gildedmimic" kind="boss" big /><KPic id="partyslime" kind="monster" /></div></dd><dt>Uniques</dt><dd>{drops('treasure')}</dd></dl>
          </article>
        )}
      </div>
      <p className="hint">{SET_BONUS}</p>
    </section>
  );
}

const MARK = { beacon: '#7fe8ff', boss: '#ffd34d', portal: '#c46cff' };
export function WorldMap({ g }) {
  const ref = useRef(), size = 560, a = g.area, sc = size / Math.max(a.W, a.H), marks = g.mapMarkers();
  useEffect(() => {
    const x = ref.current.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#000'; x.fillRect(0, 0, size, size);
    x.drawImage(g.miniBase, 0, 0, a.W * sc, a.H * sc);
    if (g.overlay) x.drawImage(g.overlay, 0, 0, a.W * sc, a.H * sc);
    x.font = '12px "Pixelify Sans", monospace'; x.textAlign = 'center';
    for (const m of marks) {
      const px = m.x * sc, py = m.y * sc;
      if (m.kind === 'region') { if (m.boss) { x.fillStyle = '#ffd34d'; x.fillRect(px - 4, py - 4, 8, 8); } }
      else if (m.kind === 'beacon') { const spr = beaconSprite(m.rid); x.drawImage(spr, px - 8, py - 24, 16, 28); }
      else { x.fillStyle = MARK[m.kind]; if (m.kind === 'boss') { x.beginPath(); x.moveTo(px, py - 6); x.lineTo(px + 6, py); x.lineTo(px, py + 6); x.lineTo(px - 6, py); x.fill(); } else x.fillRect(px - 3, py - 3, 6, 6); }
    }
    x.fillStyle = '#4dff88'; x.beginPath(); x.arc(g.p.x * sc, g.p.y * sc, 4, 0, 6.28); x.fill();
  });
  const beaconAt = (e) => {
    const r = ref.current.getBoundingClientRect(), mx = ((e.clientX - r.left) * size) / r.width, my = ((e.clientY - r.top) * size) / r.height;
    let best = null, bd = 16; for (const m of marks) if (m.kind === 'beacon') { const d = Math.hypot(m.x * sc - mx, m.y * sc - 10 - my); if (d < bd) { bd = d; best = m; } }
    return best;
  };
  const hover = (e) => { const b = beaconAt(e); if (b) { showTip(g.beaconInfo(b.id), e); ref.current.style.cursor = 'pointer'; } else { hideTip(); ref.current.style.cursor = ''; } };
  useEffect(() => () => hideTip(), []);
  const click = (e) => {
    const best = beaconAt(e);
    hideTip(); if (best) g.teleport(best.id); else g.say('Click a beacon to teleport.', '#9fd8ff');
  };
  const beacons = marks.filter((m) => m.kind === 'beacon');
  return (
    <section className="modal worldmap">
      <header><h2>World map</h2><span className="gold">{g.tpCd > 0 ? `Teleport in ${Math.ceil(g.tpCd)}s` : 'Teleport ready'}</span><button className="x" onClick={() => g.closePanel()}>Close</button></header>
      <canvas ref={ref} width={size} height={size} onClick={click} onMouseMove={hover} onMouseLeave={() => hideTip()} />
      {a.type === 'realm' && <p className="hint">Every region has its own beacon, all unlocked: hover one for details, click it to teleport. White lines are region borders; regions you have entered are tinted and named. Break a region's wards before its boss rises to weaken it.</p>}
      {a.type !== 'realm' && <p className="hint">Teleporting only works in the realm.</p>}
    </section>
  );
}

const face = (cls, skin) => skinFace(cls, skin);
/** Nexus Hall of Heroes: switch to another character, create one, or delete one (never the one you're playing). */
export function Roster({ g }) {
  const save = g.save, [making, setMaking] = useState(false), slots = 3 + (save.extraSlots || 0);
  const create = (cls) => { const c = newCharacter(save, cls); g.persist(); g.switchTo?.(c.id); };
  const del = (c) => { if (!confirm(`Delete your level ${c.lvl} ${CLASSES[c.cls].name} forever?`)) return; save.chars = save.chars.filter((x) => x.id !== c.id); g.persist(); g.ui(); };
  return (
    <section className="modal roster">
      <header><h2>Hall of Heroes</h2><button className="x" onClick={() => g.closePanel()}>Close</button></header>
      {!making ? (<>
        <div className="roster__list">
          {save.chars.map((c) => { const me = c.id === g.char.id; return (
            <article key={c.id} className={`roster__char ${me ? 'is-me' : ''}`} onMouseEnter={(e) => showTip(charTipHtml(save, c), e)} onMouseMove={moveTip} onMouseLeave={() => hideTip()}>
              <img src={face(c.cls, c.skin)} alt="" />
              <div><h3>{CLASSES[c.cls].name} <small>level {c.lvl}</small></h3><small>{STATS.filter((k) => c.base[k] >= STAT_MAX[k]).length}/8 maxed, {c.kills || 0} kills</small></div>
              <div className="roster__act">{me ? <em>Playing</em> : <><button className="primary" onClick={() => { hideTip(); g.persist(); g.switchTo?.(c.id); }}>Switch</button><button className="danger" onClick={() => { hideTip(); del(c); }}>Delete</button></>}</div>
            </article>); })}
        </div>
        {save.chars.length < slots ? <button className="roster__new" onClick={() => setMaking(true)}>Create a new character ({save.chars.length}/{slots} slots)</button> : <p className="hint">All character slots are full. Buy more at the Merchant (Upgrades).</p>}
      </>) : (<>
        <div className="roster__classes">
          {Object.entries(CLASSES).map(([id, C]) => (
            <button key={id} className="roster__class" onClick={() => { hideTip(); create(id); }} onMouseEnter={(e) => showTip(classTipHtml(save, id), e)} onMouseMove={moveTip} onMouseLeave={() => hideTip()}>
              <img src={face(id)} alt="" /><b>{C.name}</b><small>{PASSIVES[id][0]}</small>
            </button>))}
        </div>
        <p className="hint">{save.favPet ? 'Your favorite pet will follow the new character.' : 'Mark a pet as favorite in the Pet Yard and it will follow new characters.'}</p>
        <button className="ghost" onClick={() => setMaking(false)}>Back</button>
      </>)}
    </section>
  );
}

/** Nexus Enchanting Gate: spend dust to reroll an item's enchantments; locked ones are kept (each lock raises the price). */
export function Enchanter({ g }) {
  const [sel, setSel] = useState(null), dust = g.save.dust || 0;
  const locs = [...g.char.eq.map((id, i) => ({ z: 'eq', i, id })), ...g.char.inv.map((id, i) => ({ z: 'inv', i, id }))].filter((l) => item(l.id)?.ench?.length);
  const cur = sel && locs.find((l) => l.z === sel.z && l.i === sel.i), it = cur && item(cur.id), locks = it ? it.ench.filter((e) => e.lock).length : 0, cost = it ? rerollCost(it.rarity, locks) : 0;
  return (
    <section className="modal enchanter">
      <header><h2>Enchanting Gate</h2><span className="enchanter__dust">{dust} dust</span><button className="x" onClick={() => g.closePanel()}>Close</button></header>
      <p className="hint">Pick an enchanted item from your gear or inventory. Lock the enchantments you want to keep, then reroll the rest. Dungeons pay out dust; harder dungeons and mods pay more.</p>
      <div className="enchanter__body">
        <div className="enchanter__items">
          {!locs.length && <p className="empty">You carry nothing enchanted.</p>}
          {locs.map((l) => { const x = item(l.id); return (
            <button key={l.z + l.i} className={`enchanter__item ${cur && cur.z === l.z && cur.i === l.i ? 'on' : ''}`} style={{ '--rc': RARITY[x.rarity]?.color }} onClick={() => setSel({ z: l.z, i: l.i })}>
              <img src={itemIcon(l.id)} alt="" {...tipProps(l.id)} /><span>{x.name}</span><small>{l.z === 'eq' ? 'equipped' : 'inventory'}</small>
            </button>); })}
        </div>
        <div className="enchanter__detail">
          {!it ? <p className="empty">Select an item.</p> : (<>
            <h3 style={{ color: RARITY[it.rarity]?.color }}>{it.name}</h3>
            <ul>{it.ench.map((e, k) => (
              <li key={k} className={`${e.lock ? 'is-locked' : ''} ${ENCHANTS[e.id]?.unique ? 'u' : ''}`}>
                <div className="ench-row"><img className="ench-row__icon" src={enchantIcon(e.id)} alt="" /><b>{enchantName(e)}</b><span>{enchantText(e)}</span></div>
                <button className="lock" title={e.lock ? 'Locked: kept when rerolling (click to unlock)' : 'Lock: keep this one when rerolling'} aria-label={e.lock ? 'Unlock' : 'Lock'} onClick={() => g.toggleEnchantLock(cur, k)}><LockIcon on={e.lock} /></button>
              </li>))}</ul>
            <button className="primary" disabled={dust < cost || locks >= it.ench.length} onClick={() => g.rerollEnchants(cur)}>Reroll {it.ench.length - locks} enchantment{it.ench.length - locks === 1 ? '' : 's'} for {cost} dust</button>
            {locks > 0 && <p className="hint">Each lock raises the price by 60%.</p>}
          </>)}
        </div>
      </div>
    </section>
  );
}
