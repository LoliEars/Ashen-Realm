import React, { useState } from 'react';
import { CLASSES, STATS, STAT_MAX, item } from '../game/data.js';
import { setTipEl, showTip, moveTip, hideTip } from './tooltip.js';
import { charTipHtml, classTipHtml, abilityLabel } from './heroTips.js';
import { playerSprite, itemIcon } from '../game/sprites.js';

const cache = {};
const face = (cls, skin) => (cache[cls + skin] ??= playerSprite(cls, skin).toDataURL());

export default function CharSelect({ save, onPlay, onCreate, onDelete, onReset }) {
  const [creating, setCreating] = useState(!save.chars.length);
  const extra = save.extraSlots || 0, slots = 3 + extra, pool = save.famePool || 0;
  const stars = Object.values(save.best || {}).reduce((n, l) => n + Math.floor(l / 5), 0);
  const tip = (html) => ({ onMouseEnter: (e) => showTip(html(), e), onMouseMove: moveTip, onMouseLeave: () => hideTip() });
  const go = (fn) => () => { hideTip(); fn(); };

  return (
    <main className="select">
      <header className="select__head">
        <h1>Ashen Realm</h1>
        <p>An original top-down action RPG. Permadeath. Your vault, gold and pets survive.</p>
        <div className="select__fame">Total fame <b>{save.fame}</b>, gold <b>{save.gold || 0}</b>, pets <b>{save.pets.length}</b>, rank <b>{stars} stars</b>, realms cleared <b>{save.cleared || 0}</b>{pool ? <>, unspent fame <b>{pool}</b></> : null}</div>
      </header>

      {!creating && (
        <section className="select__chars">
          {save.chars.map((c) => (
            <article key={c.id} className="char" {...tip(() => charTipHtml(save, c))}>
              <img src={face(c.cls, c.skin)} alt="" />
              <div><h3>{CLASSES[c.cls].name} <small>level {c.lvl}</small></h3>
                <div className="char__eq">{c.eq.map((id, i) => id ? <img key={i} src={itemIcon(id)} alt={item(id).name} /> : <span key={i} />)}</div>
                <small>{STATS.filter((k) => c.base[k] >= STAT_MAX[k]).length}/8 maxed, {c.kills || 0} kills{c.packs ? `, ${c.packs} backpack${c.packs > 1 ? 's' : ''}` : ''}</small>
              </div>
              <div className="char__act"><button className="primary" onClick={go(() => onPlay(c.id))}>Play</button><button className="danger" onClick={() => { hideTip(); if (confirm('Delete this character forever?')) onDelete(c.id); }}>Delete</button></div>
            </article>
          ))}
          {save.chars.length < slots ? <button className="char char--new" onClick={go(() => setCreating(true))}>New character ({save.chars.length}/{slots} slots)</button> : <p className="hint">All character slots are full. Buy more at the Merchant in the Nexus (Upgrades).</p>}
        </section>
      )}

      {creating && (
        <section className="select__new">
          <h2>Choose a class <small>hover a class for its overview</small></h2>
          <div className="classes">
            {Object.entries(CLASSES).map(([id, C]) => (
              <button key={id} className="class" onClick={() => { hideTip(); onCreate(id); }} {...tip(() => classTipHtml(save, id))}>
                <img src={face(id)} alt="" />
                <h3>{C.name}</h3>
                <small>{C.weapon} · {abilityLabel(C.ability).toLowerCase()} · {C.armor}</small>
              </button>
            ))}
          </div>
          {save.chars.length > 0 && <button className="ghost" onClick={go(() => setCreating(false))}>Back</button>}
        </section>
      )}

      {!creating && !!save.graveyard.length && (
        <section className="select__yard"><h2>Graveyard</h2>
          <ul>{save.graveyard.slice(0, 6).map((d, i) => <li key={i}><b>{CLASSES[d.cls]?.name || d.cls}</b> level {d.lvl}, {d.maxed}/8 maxed, {d.fame} fame, slain by {d.killer}</li>)}</ul>
        </section>
      )}
      <div className="tip" ref={setTipEl} />
      <footer><button className="ghost" onClick={onReset}>Erase all data</button>
        <p>WASD move. Mouse aims, hold to shoot. Space ability. F interact. Left Shift rotates left, C rotates right, G resets the camera, X off-centers it. Z toggles autofire. V and B use health and mana potions. H opens the codex. Scroll anywhere to zoom the minimap. T opens the world map (click a beacon to teleport). Q / E use inventory slots 1 and 2, 3-8 use the other slots. Hold Left Ctrl to show bag contents. Enter chat. M mute. R Nexus. Drag items to move or drop.</p></footer>
    </main>
  );
}
