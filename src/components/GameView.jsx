import React, { useEffect, useRef, useState } from 'react';
import { Game, xpNeed } from '../game/engine.js';
import { CLASSES, PASSIVES, DUNGEONS, item, modSummary } from '../game/data.js';
import { setTipEl, showTip, moveTip, hideTip } from './tooltip.js';
import { itemIcon, statusIcon, spriteURL, enemySprite } from '../game/sprites.js';
import { unlock, isMuted, setMuted } from '../game/audio.js';
import { Stats, Inventory, Vault, Pets, Shop, Wardrobe, Roster, Enchanter, Quests, Guild, Codex, WorldMap } from './Panels.jsx';

const STATUS_HINT = { slowed: 'Slowed: half speed', weak: 'Weak: half damage', sick: 'Sick: no health regeneration', dazed: 'Dazed: slower fire rate', quiet: 'Quiet: cannot use abilities', bleeding: 'Bleeding: losing health', confused: 'Confused: controls reversed', paralyzed: 'Paralyzed: cannot move', berserk: 'Berserk: more damage and fire rate', armored: 'Armored: double defense', invis: 'Invisible', speedy: 'Speedy', healing: 'Healing', broken: 'Armor Broken: your DEF counts as 0', stunned: 'Stunned: cannot shoot', exposed: 'Exposed: -10 DEF', cursed: 'Cursed: take 25% more damage', incombat: 'In Combat: half health regeneration', petstasis: 'Pet Stasis: your pet is frozen', drought: 'Drought: no mana regeneration', energized: 'Energized: triple mana regeneration', inspired: 'Inspired: faster, longer shots', damaging: 'Damaging: +25% weapon damage', invuln: 'Invulnerable: takes no damage' };

/** The spot a switched-out hero stood on, for the next hero to start at. */
const SWITCH_AT = { spot: null };

export default function GameView({ save, charId, onExit, onSwitch }) {
  const cv = useRef(), mini = useRef(), gref = useRef(null);
  const [, tick] = useState(0);

  useEffect(() => {
    const g = new Game(save, charId, () => tick((n) => n + 1)); gref.current = g;
    // switching characters (Hall of Heroes) hands over the spot you stood on, so the new hero appears right there
    const at = SWITCH_AT.spot; SWITCH_AT.spot = null; if (at && g.area?.type === at.area && !g.solid(at.x, at.y)) { g.p.x = at.x; g.p.y = at.y; g.cam = at.cam || 0; }
    g.switchTo = (id) => { g.persist(); SWITCH_AT.spot = { area: g.area?.type, x: g.p.x, y: g.p.y, cam: g.cam }; onSwitch?.(id); };
    const canvas = cv.current, ctx = canvas.getContext('2d', { alpha: false }); let raf, last = null, next = 0;
    const resize = () => { canvas.width = innerWidth; canvas.height = innerHeight; };
    const loop = (t) => {
      raf = requestAnimationFrame(loop);
      // capped at 60 fps: 120/144 Hz screens would otherwise draw (and simulate) every frame two or more times over
      if (t < next - 3) return; next = Math.max(next + 1000 / 60, t);
      const dt = last == null ? 0 : (t - last) / 1000; last = t;
      try { g.update(dt); g.render(ctx, mini.current); } catch (err) { console.error(err); }
    };
    const typing = (e) => e.target?.tagName === 'INPUT';
    const kd = (e) => {
      if (typing(e)) return;
      unlock();
      // no browser shortcuts while playing (Ctrl+D bookmark, Ctrl+S, Ctrl+F, F1..., quick-find, Tab focus ...)
      if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab' || e.key === '/' || e.key === "'" || /^F([1-4]|[6-9]|10)$/.test(e.key)) e.preventDefault();
      if (e.code === 'ShiftLeft') { g.keys.add('rotl'); return; }
      if (e.code === 'ControlLeft') { g.showLoot = true; return; }
      const k = e.key.toLowerCase();
      if (k === ' ') { e.preventDefault(); const was = g.abDown; g.abDown = true; g.ability(); if (!was) g.ui(); return; }
      if (e.repeat) return;
      if (k === 'enter') { e.preventDefault(); g.keys.clear(); g.chatOpen = true; g.ui(); }
      else if (k.length === 1 && 'wasdc'.includes(k)) g.keys.add(k);
      else if (k === 'g') g.cam = 0;
      else if (k === 't') { g.panel = g.panel === 'map' ? null : 'map'; g.ui(); }
      else if (k === 'q') g.useItem(0);
      else if (k === 'e') g.useItem(1);
      else if (/^[3-8]$/.test(k)) g.useItem(+k - 1);
      else if (k === 'h') { g.panel = g.panel === 'codex' ? null : 'codex'; g.ui(); }
      else if (k === 'x') { g.lookUp = !g.lookUp; }
      else if (k === 'z') g.toggleAuto();
      else if (k === 'v') g.usePotion('hp');
      else if (k === 'b') g.usePotion('mp');
      else if (k === 'm') { setMuted(!isMuted()); g.say(isMuted() ? 'Sound off.' : 'Sound on.', '#9fd8ff'); }
      else if (k === 'f') g.interact();
      else if (k === 'r') g.nexusKey();
      else if (k === 'escape') g.closePanel();
    };
    const ku = (e) => { if (e.key === ' ') { g.abDown = false; g.abilityUp(); g.ui(); return; } if (e.code === 'ShiftLeft') g.keys.delete('rotl'); else if (e.code === 'ControlLeft') g.showLoot = false; else g.keys.delete(e.key.toLowerCase()); };
    const bl = () => { if (g.abDown) { g.abDown = false; g.abilityUp?.(); } g.mouse.down = false; g.focus = false; g.keys.clear(); g.showLoot = false; };
    const mm = (e) => { g.mouse.x = e.clientX; g.mouse.y = e.clientY;
      // hovering the yellow quest arrow names the encounter it points at
      const A = g.arrowAt, on = A && e.target === cv.current && Math.hypot(e.clientX - A.x, e.clientY - A.y) < 20;
      if (on) { showTip(`<img class="tip__mob" src="${spriteURL(enemySprite(A.e.def))}" alt="">`, e); g._arrowTip = true; } // just a picture of what it points at
      else if (g._arrowTip) { g._arrowTip = false; hideTip(); } };
    const md = (e) => { unlock(); if (e.button === 0) g.mouse.down = true; };
    const mu = (e) => { if (!e || e.button === 0) g.mouse.down = false; };
    const wh = (e) => { if (e.target.closest && e.target.closest('.modal, .pmods')) return; /* scrollable panels scroll; elsewhere the wheel zooms the minimap */ e.preventDefault(); g.miniR = Math.max(14, Math.min(110, g.miniR * (e.deltaY < 0 ? 0.85 : 1 / 0.85))); };
    // Ctrl+W can't be cancelled by a page: ask before the tab closes, and offer fullscreen keyboard lock (Chrome/Edge).
    const bu = (e) => { e.preventDefault(); e.returnValue = ''; return ''; };
    const fsc = () => { if (!document.fullscreenElement) navigator.keyboard?.unlock?.(); };
    addEventListener('beforeunload', bu); document.addEventListener('fullscreenchange', fsc);
    resize(); raf = requestAnimationFrame(loop); tick((n) => n + 1);
    addEventListener('resize', resize); addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('mousemove', mm); addEventListener('mouseup', mu); addEventListener('blur', bl); addEventListener('dragstart', bl); addEventListener('dragend', bl); addEventListener('wheel', wh, { passive: false });
    canvas.addEventListener('mousedown', md); canvas.addEventListener('contextmenu', (e) => e.preventDefault()); /* no context menu over the game */
    return () => { removeEventListener('beforeunload', bu); document.removeEventListener('fullscreenchange', fsc); cancelAnimationFrame(raf); removeEventListener('resize', resize); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); removeEventListener('blur', bl); removeEventListener('dragstart', bl); removeEventListener('dragend', bl); removeEventListener('wheel', wh); canvas.removeEventListener('mousedown', md); g.persist(); };
  }, [save, charId]);

  const g = gref.current;
  useEffect(() => { hideTip(); }, [g?.panel]); // opening or closing a window clears any tooltip it left behind (e.g. a codex picture)
  const drop = (e) => { e.preventDefault(); try { g.dropItem(JSON.parse(e.dataTransfer.getData('text/plain'))); } catch { /* ignore */ } };
  if (!g) return <div className="game"><canvas ref={cv} className="stage" /></div>;
  const s = g.stats(), c = g.char, ab = item(c.eq[1]), cdPct = ab ? Math.max(0, g.p.abCd) / ab.cd : 0, zone = g.zoneAt(g.p.x, g.p.y);
  const st = Object.entries(g.p.st).filter(([, v]) => v > 0);
  const lines = g.chat.slice(-9).filter((l) => g.chatOpen || g.t - l.t < 14);
  const submit = (e) => {
    if (e.key === 'Enter') { g.command(e.target.value); g.chatOpen = false; g.ui(); }
    else if (e.key === 'Escape') { g.chatOpen = false; g.ui(); }
  };

  return (
    <div className="game" onDragOver={(e) => e.preventDefault()} onDrop={drop}>
      <canvas ref={cv} className="stage" onContextMenu={(e) => e.preventDefault()} />
      <div className={`vignette vignette--${g.area.type}`} />
      <div className="tip" ref={setTipEl} />
      <div className="hud-left">
        <div className="who" title={PASSIVES[c.cls].join(": ")}><b>{CLASSES[c.cls].name}</b> level {c.lvl}{g.maxed() > 0 && <em> {g.maxed()}/8 maxed</em>}<span className="gold"> {g.save.gold}g</span><span className="dust"> {g.save.dust || 0} dust</span></div>
        <Bar cls="hp" v={g.p.hp} max={s.hp} /><Bar cls="mp" v={g.p.mp} max={s.mp} />
        <Bar cls="xp" v={c.lvl >= 20 ? 1 : c.xp} max={c.lvl >= 20 ? 1 : xpNeed(c.lvl)} label={c.lvl >= 20 ? 'Max level' : `${c.xp}/${xpNeed(c.lvl)} XP`} />
        <div className="status">{g.autofire && <span className="chip chip--auto">Autofire</span>}{st.map(([k, v]) => <span key={k} className={`chip chip--icon chip--${k}`} onMouseEnter={(e) => showTip(`<b>${STATUS_HINT[k] || k}</b>`, e)} onMouseMove={moveTip} onMouseLeave={() => hideTip()}><img src={spriteURL(statusIcon(k))} alt={k} />{Math.ceil(v)}s</span>)}</div>
        <ul className="tracker">{g.save.quests.filter((q) => q.have < q.need).slice(0, 3).map((q, i) => <li key={i}>{q.name} <b>{q.have}/{q.need}</b></li>)}</ul>
        {g.qTarget && !g.qTarget.dead && <div className="qtarget">Quest target: {g.qTarget.def.name}</div>}
      </div>
      {g.banner && <div className="banner">{g.banner.txt}</div>}
      {g.meter && <Meter m={g.meter} />}
      {g.dialog && (
        <div className="dialog">
          <b>{g.dialog.who}</b><p>{g.dialog.text}</p>
          <div className="dialog__opts">{(g.dialog.opts || [['Close', () => {}]]).map((o, i) => <button key={i} onClick={() => g.mlOpt(i)}>{o[0]}</button>)}</div>
        </div>
      )}
      {g.uniqueToast && g.t - g.uniqueToast.at < 4.5 && (
        <div className="utoast" key={g.uniqueToast.at}><img src={itemIcon(g.uniqueToast.id)} alt="" /><div><small>Unique drop</small><b>{item(g.uniqueToast.id).name}</b></div></div>
      )}
      {g.finale > 0 && <div className="closing">The realm is dying! The Sovereign's Keep opens in {Math.ceil(g.finale)}s.</div>}
      {g.closing > 0 && <div className="closing">Realm collapses in {Math.ceil(g.closing)}s. Take a portal or press R!</div>}
      <div className="hud-right">
        <div className="mapbox"><canvas ref={mini} width={160} height={160} title="Click for the world map (T)" onClick={() => { g.panel = g.panel === 'map' ? null : 'map'; g.ui(); }} /><div className="mapbox__zoom"><button title="Zoom the minimap in" onClick={() => { g.miniR = Math.max(14, g.miniR * 0.8); g.ui(); }}>+</button><button title="Zoom the minimap out" onClick={() => { g.miniR = Math.min(110, g.miniR / 0.8); g.ui(); }}>-</button></div>
          {g.area.type === 'realm' && <Bar cls="xp" v={g.score} max={100} label={`Realm score ${Math.floor(g.score)}%`} />}
          <div className="mapbox__name">{zone >= 0 ? `${g.regionName()}` : g.area.name}</div>
          {g.area.type === 'dungeon' && <ModChip mod={g.mod} />}</div>
        <Stats g={g} />
        <Inventory g={g} />
      </div>
      {g.nearPortal?.kind === 'dungeon' && <PortalMods q={g.nearPortal} />}
      <div className="hud-bottom">
        {g.prompt && <div className="prompt">{g.prompt}</div>}
        <div className={`abbtn ${g.abDown ? 'is-held' : ''}`} title={ab?.desc}>{ab && <img src={itemIcon(c.eq[1])} alt="" />}<i style={{ height: `${cdPct * 100}%` }} /><span>Space, {ab ? g.abMp() : 0} MP</span></div>
      </div>
      <div className="chat">
        <ul>{lines.map((l, i) => <li key={i} style={{ color: l.col }}>{l.txt}</li>)}</ul>
        {g.chatOpen ? <input autoFocus placeholder="Say something or type /help" maxLength={120} onKeyDown={submit} onBlur={() => { g.chatOpen = false; }} /> : <small>Shift/C rotate, G reset, X off-center, Z autofire, V/B potions, H codex, T map, scroll zooms the minimap, F interact, Q/E/3-8 items, hold Ctrl for loot, M mute.</small>}
      </div>
      {g.panel === 'vault' && <Vault g={g} />}
      {g.panel === 'pets' && <Pets g={g} />}
      {g.panel === 'shop' && <Shop g={g} />}
      {g.panel === 'wardrobe' && <Wardrobe g={g} />}
      {g.panel === 'roster' && <Roster g={g} />}
      {g.panel === 'enchanter' && <Enchanter g={g} />}
      {g.panel === 'quests' && <Quests g={g} />}
      {g.panel === 'guild' && <Guild g={g} />}
      {g.panel === 'codex' && <Codex g={g} />}
      {g.panel === 'map' && <WorldMap g={g} />}
      {g.dead && (
        <div className="death">
          <div className="death__card">
            <h1>You died</h1>
            <p>{CLASSES[g.dead.cls].name}, level {g.dead.lvl}, slain by <b>{g.dead.killer}</b> in {g.dead.area}.</p>
            <dl><dt>Fame earned</dt><dd>{g.dead.fame}</dd><dt>Stats maxed</dt><dd>{g.dead.maxed}/8</dd><dt>Kills</dt><dd>{g.dead.kills}</dd></dl>
            <button onClick={onExit}>Back to characters</button>
          </div>
        </div>
      )}
    </div>
  );
}

/** The dance meter (top left): attack name, progress, and what speeds it up. */
function Meter({ m }) {
  const hint = m.kind === 'dmg' ? `Damage phase: hit the dancer (${m.dps ?? 0} DPS)` : m.kind === 'fish' ? 'Shoot to cast at the ripples' : m.near ? 'Lantern lit!' : 'Stand by the lantern';
  return (
    <div className={`meter meter--${m.kind}`}>
      <header><b>{m.name}</b><span>{m.who}</span></header>
      <div className="meter__bar"><i style={{ width: `${Math.round(Math.max(0, Math.min(1, m.v)) * 100)}%` }} />{m.kind === 'lw' && [1, 2, 3].map((k) => <em key={k} style={{ left: `${k * 25}%` }} />)}</div>
      <footer><span className={m.near ? 'is-lit' : ''}>{hint}</span>{m.spirits != null && <span>{m.spirits} spirits</span>}{m.kind === 'lw' && <span>{['Gentle', 'Moderate', 'Intense', 'Climax'][m.stage || 0]}</span>}</footer>
    </div>
  );
}

function Bar({ cls, v, max, label }) {
  return <div className={`bar bar--${cls}`}><i style={{ width: `${Math.max(0, Math.min(1, v / max)) * 100}%` }} /><span>{label ?? `${Math.ceil(Math.max(0, v))}/${Math.round(max)}`}</span></div>;
}

const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
/** Small badge over the minimap; hover for the full list of modifiers and rewards (shown in the floating tooltip, so nothing reflows). */
/** Shown at the bottom of the side column while you stand on a dungeon portal: its grade and every mod, before you enter. */
function PortalMods({ q }) {
  const m = q.mod, d = DUNGEONS[q.d];
  return (
    <div className="pmods" style={{ '--mc': m ? m.color : '#6a6f80' }}>
      <header><b>{d.name}</b><span>{m ? `Grade ${m.tier}` : 'No grade'}</span></header>
      {m ? <>
        <ul>{m.lines.map((l) => <li key={l.id} className={l.easy ? 'is-easy' : ''}><b>{l.name}</b><span>{l.desc}</span>{l.reward && <em>{l.reward}</em>}</li>)}</ul>
        <footer>+{Math.round((m.loot - 1) * 100)}% loot · +{Math.round((m.xp - 1) * 100)}% XP</footer>
      </> : <p>No modifiers.</p>}
    </div>
  );
}
function ModChip({ mod }) {
  if (!mod) return <div className="modchip modchip--none">No mods</div>;
  const html = `<b style="color:${mod.color}">Grade ${mod.tier}: ${mod.lines.length} modifier${mod.lines.length > 1 ? 's' : ''}</b>`
    + mod.lines.map((l) => `<div style="margin-top:4px"><span style="color:${l.easy ? '#8fd14f' : '#ff9a9a'}">${esc(l.name)}</span><br>${esc(l.desc)}${l.reward ? ` <span style="color:#ffd34d">${esc(l.reward)}</span>` : ''}</div>`).join('')
    + `<div style="margin-top:6px;color:#ffd34d">Total: +${Math.round((mod.loot - 1) * 100)}% loot, +${Math.round((mod.xp - 1) * 100)}% XP</div>`;
  return (
    <div className="modchip" style={{ '--mc': mod.color }} onMouseEnter={(e) => showTip(html, e)} onMouseMove={moveTip} onMouseLeave={() => hideTip()}>
      <b>{mod.tier}</b><span>+{Math.round((mod.loot - 1) * 100)}% loot</span><span>+{Math.round((mod.xp - 1) * 100)}% XP</span>
    </div>
  );
}
