// Tiny procedural sound effects (Web Audio). Silent when unsupported or muted.
let ctx = null; const last = {};
let muted = false;
try { muted = localStorage.getItem('ashen-mute') === '1'; } catch { /* ignore */ }
export const isMuted = () => muted;
export function setMuted(v) { muted = v; try { localStorage.setItem('ashen-mute', v ? '1' : '0'); } catch { /* ignore */ } }
export function unlock() {
  if (!ctx && typeof AudioContext !== 'undefined') { try { ctx = new AudioContext(); } catch { /* ignore */ } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
function tone(f0, f1, dur, type = 'square', vol = 0.04, delay = 0) {
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
}
const GAP = { shoot: 70, kill: 50, loot: 160, hurt: 100 };
export function sfx(name, arg) {
  if (muted || !ctx) return;
  const now = performance.now(); if (now - (last[name] || 0) < (GAP[name] || 0)) return; last[name] = now;
  switch (name) {
    case 'shoot': { const base = { bow: 900, staff: 500, sword: 400, wand: 800, dagger: 1000, axe: 350, spear: 700, orb: 450 }[arg] || 600; tone(base, base * 0.5, 0.07, 'square', 0.025); break; }
    case 'hurt': tone(200, 70, 0.16, 'sawtooth', 0.05); break;
    case 'kill': tone(300, 650, 0.09, 'triangle', 0.04); break;
    case 'boss': tone(120, 40, 0.5, 'sawtooth', 0.07); tone(400, 900, 0.3, 'triangle', 0.05, 0.1); break;
    case 'level': [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.14, 'triangle', 0.05, i * 0.09)); break;
    case 'loot': tone(1200, 1900, 0.1, 'sine', 0.04); break;
    case 'ability': tone(300, 1000, 0.22, 'sawtooth', 0.04); break;
    case 'unique': [659, 784, 988, 1319].forEach((f, i) => tone(f, f * 1.02, 0.22, 'triangle', 0.05, i * 0.08)); tone(110, 220, 0.6, 'sine', 0.05); break;
    case 'portal': tone(180, 900, 0.45, 'sine', 0.05); break;
    default: break;
  }
}
