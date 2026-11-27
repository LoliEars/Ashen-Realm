import React, { useState } from 'react';
import { loadSave, resetSave, writeSave } from './game/save.js';
import { newCharacter } from './game/engine.js';
import CharSelect from './components/CharSelect.jsx';
import GameView from './components/GameView.jsx';

export default function App() {
  const [save, setSave] = useState(loadSave);
  const [charId, setCharId] = useState(null);
  const [, bump] = useState(0);
  const refresh = () => { writeSave(save); bump((n) => n + 1); };

  if (charId != null) {
    return <GameView key={charId} save={save} charId={charId} onExit={() => { setCharId(null); refresh(); }} onSwitch={(id) => { writeSave(save); setCharId(id); }} />;
  }
  return (
    <CharSelect
      save={save}
      onPlay={setCharId}
      onCreate={(cls) => setCharId(newCharacter(save, cls).id)}
      onDelete={(id) => { save.chars = save.chars.filter((c) => c.id !== id); refresh(); }}
      onReset={() => { if (confirm('Erase every character, vault item and pet?')) setSave(resetSave()); }}
    />
  );
}
