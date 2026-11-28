import { rollEnchants, enchantStats, parseEnchants } from './enchants.js';
import { scaleDesc } from './uniques.js';
// All names, stats and art in this file are original to this project.
import { SCRIPTS, KEEPER_SCRIPTS } from './bosses.js';
export const STATS = ['hp', 'mp', 'atk', 'def', 'spd', 'dex', 'vit', 'wis'];
export const STAT_LABEL = { hp: 'HP', mp: 'MP', atk: 'ATT', def: 'DEF', spd: 'SPD', dex: 'DEX', vit: 'VIT', wis: 'WIS' };
export const STAT_MAX = { hp: 700, mp: 252, atk: 75, def: 25, spd: 50, dex: 75, vit: 40, wis: 50 };
export const TIER_COLORS = ['#9a9a9a', '#6fcf6f', '#4da6ff', '#b47cff', '#ffb347', '#ff6b6b', '#ffffff'];

export const CLASSES = {
  pyromancer:  { name: 'Pyromancer',  color: '#d9482b', trim: '#ffb347', weapon: 'staff',  ability: 'core',   armor: 'robe',    base: [100, 140, 12, 0, 12, 12, 10, 18], desc: 'Fire mage. Hurls a molten core that bursts and leaves the ground burning.' },
  rogue:       { name: 'Rogue',       color: '#5a4a3a', trim: '#c8a070', weapon: 'dagger',   ability: 'cloak',     armor: 'leather', base: [125, 100, 12, 0, 15, 15, 10, 10], desc: 'Agile blade. Cloak slips out of sight; strikes hit hardest on fresh foes.' },
  archer:      { name: 'Archer',      color: '#4a7a3a', trim: '#e8d8a0', weapon: 'bow',      ability: 'quiver',    armor: 'leather', base: [130, 100, 12, 0, 12, 13, 12, 12], desc: 'Steady marksman. Arrows pierce one foe further than anyone else.' },
  wizard:      { name: 'Wizard',      color: '#3a4ab0', trim: '#ffd34d', weapon: 'staff',    ability: 'spell',     armor: 'robe',    base: [100, 150, 13, 0, 10, 12, 10, 15], desc: 'Glass cannon. Cheap, frequent spell bursts at the cursor.' },
  warrior:     { name: 'Warrior',     color: '#b03a2a', trim: '#e8c870', weapon: 'sword',    ability: 'helm',      armor: 'heavy',   base: [200, 90, 15, 0, 7, 10, 12, 10],   desc: 'Front-line brawler. The helm sends him berserk: more damage, faster swings.' },
  priest:      { name: 'Priest',      color: '#f0e8d8', trim: '#d8b050', weapon: 'wand',     ability: 'tome',      armor: 'robe',    base: [100, 150, 12, 0, 12, 12, 10, 16], desc: 'Healer. Tome heals and cleanses, and mana flows back quickly.' },
  knight:      { name: 'Knight',      color: '#7a8aa8', trim: '#4a6ad8', weapon: 'sword',    ability: 'shield',    armor: 'heavy',   base: [200, 100, 14, 5, 7, 10, 12, 10],  desc: 'Unshakeable tank. Shield doubles armor; stuns and dazes slide off.' },
  paladin:     { name: 'Paladin',     color: '#e8e0c0', trim: '#4a8ae8', weapon: 'sword',    ability: 'seal',      armor: 'heavy',   base: [200, 95, 12, 2, 12, 12, 10, 10],  desc: 'Holy knight. Seal grants Damaging and Healing.' },
  assassin:    { name: 'Assassin',    color: '#2a3a2a', trim: '#7ad04a', weapon: 'dagger',   ability: 'poison',    armor: 'leather', base: [150, 100, 12, 0, 15, 15, 10, 10], desc: 'Venom specialist. Every cut poisons; flasks melt whole packs.' },
  necromancer: { name: 'Necromancer', color: '#3a2a3a', trim: '#a0e0a0', weapon: 'staff',    ability: 'skull',     armor: 'robe',    base: [100, 110, 12, 0, 12, 12, 10, 15], desc: 'Life thief. Skull drains foes; every kill feeds his mana.' },
  huntress:    { name: 'Huntress',    color: '#6a4a2a', trim: '#d8e8a0', weapon: 'bow',      ability: 'trap',      armor: 'leather', base: [130, 100, 12, 0, 12, 12, 12, 12], desc: 'Trapper. Lays traps that burst and slow; arrows sometimes snare.' },
  mystic:      { name: 'Mystic',      color: '#5a3a8a', trim: '#c8e0ff', weapon: 'staff',    ability: 'orb', armor: 'robe',    base: [100, 150, 10, 0, 12, 10, 15, 15], desc: 'Controller. The orb freezes foes in stasis and curses them.' },
  trickster:   { name: 'Trickster',   color: '#2a2a4a', trim: '#e8a0ff', weapon: 'dagger',   ability: 'prism',     armor: 'leather', base: [150, 100, 10, 0, 15, 12, 12, 10], desc: 'Illusionist. Blinks away and leaves an exploding decoy behind.' },
  sorcerer:    { name: 'Sorcerer',    color: '#8a1a3a', trim: '#ffd060', weapon: 'wand',     ability: 'scepter',   armor: 'robe',    base: [100, 150, 10, 0, 12, 12, 15, 12], desc: 'Storm caller. Scepter lightning chains from foe to foe.' },
  ninja:       { name: 'Ninja',       color: '#1a1a2a', trim: '#d83a3a', weapon: 'katana',   ability: 'star',      armor: 'leather', base: [150, 100, 15, 0, 13, 10, 10, 12], desc: 'Swift killer. Katana and a fan of piercing stars.' },
  samurai:     { name: 'Samurai',     color: '#8a2a2a', trim: '#e8c070', weapon: 'katana',   ability: 'wakizashi', armor: 'heavy',   base: [200, 100, 15, 5, 7, 10, 10, 10],  desc: 'Disciplined duelist. A flurry of cuts, and sturdier while healthy.' },
  bard:        { name: 'Bard',        color: '#c86a2a', trim: '#ffe08a', weapon: 'bow',      ability: 'lute',      armor: 'robe',    base: [100, 150, 12, 0, 12, 12, 10, 15], desc: 'Minstrel. Songs inspire and heal, and scatter notes around.' },
  summoner:    { name: 'Summoner',    color: '#2a6a6a', trim: '#ffe8a0', weapon: 'wand',     ability: 'mace',      armor: 'robe',    base: [100, 150, 12, 0, 12, 10, 12, 15], desc: 'Spirit caller. The mace raises spirits that fight beside you.' },
  kensei:      { name: 'Kensei',      color: '#3a3a5a', trim: '#c8d8ff', weapon: 'katana',   ability: 'sheath',    armor: 'heavy',   base: [200, 100, 15, 0, 10, 12, 10, 10], desc: 'Sword saint. Dashes through foes; the first cut after a pause is doubled.' },
  druid:       { name: 'Druid',       color: '#3a6a2a', trim: '#e8a0c8', weapon: 'wand',     ability: 'sigil',     armor: 'leather', base: [130, 120, 12, 0, 12, 10, 12, 15], desc: 'Grove keeper. Sigils grow healing groves that entangle foes.' },
};
/** Item families some class can use (axe, spear and rune are retired: old ones convert, see migrateItem). */
export const LIVE_WT = [...new Set(Object.values(CLASSES).map((c) => c.weapon))];
export const LIVE_AB = [...new Set(Object.values(CLASSES).map((c) => c.ability))];
/** Retired families convert to a live one: axes become swords, spears katanas, war runes helms, orbs staves. */
export const migrateItem = (id) => (typeof id === 'string' ? id.replace(/^w:axe:/, 'w:sword:').replace(/^w:spear:/, 'w:katana:').replace(/^a:rune:/, 'a:helm:').replace(/^w:orb:/, 'w:staff:').replace(/^a:mysticorb:/, 'a:orb:') : id);
/** Retired classes: their characters become the nearest new class. */
export const CLASS_MOVED = { berserker: 'warrior', warden: 'samurai', templar: 'knight', cleric: 'priest', shade: 'rogue', hexer: 'necromancer', ranger: 'archer' };

// Weapon families: shots, spread (deg), rate multiplier, range (tiles), speed (tiles/s), pierce, base damage at tier 0
const WT = {
  bow:    { names: ['Shortbow', 'Longbow', 'Recurve', 'Hunter Bow', 'Stormbow', 'Wyrmbow', 'Dawnbow'], shots: 1, spread: 0, rate: 0.9, range: 8.5, spd: 18, pierce: 1, dmg: 24, shape: 'arrow' },
  staff:  { names: ['Ember Rod', 'Flame Staff', 'Cinder Staff', 'Pyre Staff', 'Magma Staff', 'Sunfire Staff', 'Phoenix Staff'], shots: 1, spread: 0, rate: 0.75, range: 7.5, spd: 15, pierce: 1, dmg: 38, shape: 'orb' },
  sword:  { names: ['Iron Blade', 'Steel Sword', 'Knight Sword', 'Crusader', 'Dragonedge', 'Voidblade', 'Radiant Edge'], shots: 1, spread: 0, rate: 1.0, range: 4.2, spd: 14, pierce: 2, dmg: 52, shape: 'slash' },
  wand:   { names: ['Twig Wand', 'Oak Wand', 'Moon Wand', 'Star Wand', 'Sage Wand', 'Halo Wand', 'Seraph Wand'], shots: 2, spread: 10, rate: 0.85, range: 6.5, spd: 14, pierce: 1, dmg: 20, shape: 'orb' },
  dagger: { names: ['Pocket Knife', 'Stiletto', 'Kris', 'Shiv of Night', 'Venom Fang', 'Gloom Fang', 'Eclipse Fang'], shots: 1, spread: 0, rate: 1.4, range: 3.6, spd: 16, pierce: 1, dmg: 34, shape: 'slash' },
  axe:    { names: ['Hatchet', 'Hand Axe', 'War Axe', 'Reaver', 'Doom Axe', 'Titan Axe', 'World Cleaver'], shots: 3, spread: 22, rate: 0.7, range: 3.8, spd: 13, pierce: 1, dmg: 36, shape: 'slash' },
  spear:  { names: ['Spike', 'Pike', 'Halberd', 'Lancer', 'Drake Spear', 'Sky Piercer', 'Lightbringer'], shots: 1, spread: 0, rate: 0.8, range: 6.0, spd: 17, pierce: 4, dmg: 56, shape: 'arrow' },
  katana: { names: ['Bokken', 'Uchigatana', 'Tachi', 'Shadow Katana', 'Moonblade', 'Thunder Katana', 'Sunfire Katana'], shots: 1, spread: 0, rate: 1.05, range: 4.8, spd: 15, pierce: 3, dmg: 46, shape: 'slash', wave: true },
  orb:    { names: ['Murky Orb', 'Bone Orb', 'Grim Orb', 'Hex Orb', 'Plague Orb', 'Soul Orb', 'Abyss Orb'], shots: 3, spread: 18, rate: 0.7, range: 6.2, spd: 12, pierce: 1, dmg: 24, shape: 'orb' },
};
export const WEAPON_COLORS = { bow: '#d9b86a', staff: '#ff8c42', sword: '#cfd8e3', wand: '#9fd8ff', dagger: '#b9a3ff', axe: '#e58a6a', spear: '#9fe0c8', orb: '#c46cff', katana: '#e8e8ff' };

// Ability families: mp cost, cooldown seconds (tier scales power)
const AB = {
  quiver: { names: ['Hunter Quiver', 'Swift Quiver', 'Storm Quiver', 'Wyrm Quiver', 'Dawn Quiver', 'Astral Quiver'], mp: 30, cd: 0.6, desc: 'Fires a cone of piercing arrows.' },
  spell:  { names: ['Ember Tome', 'Fire Grimoire', 'Magma Codex', 'Sunfire Spell', 'Inferno Spell', 'Cataclysm'], mp: 55, cd: 0.8, desc: 'Releases a nova of fire bolts at your cursor.' },
  shield: { names: ['Buckler Aegis', 'Tower Aegis', 'Bastion Aegis', 'Titan Aegis', 'Mythril Aegis', 'Eternal Aegis'], mp: 40, cd: 0.8, desc: 'Armored and speedy for a few seconds.' },
  tome:   { names: ['Healing Tome', 'Mender Tome', 'Sanctum Tome', 'Dawn Tome', 'Seraph Tome', 'Divine Tome'], mp: 45, cd: 0.6, desc: 'Heals you and cleanses weakness.' },
  cloak:  { names: ['Dusk Cloak', 'Shadow Cloak', 'Phantom Cloak', 'Wraith Cloak', 'Void Cloak', 'Eclipse Cloak'], mp: 50, cd: 1.0, desc: 'Turn invisible; enemies lose track of you.' },
  rune:   { names: ['War Rune', 'Blood Rune', 'Rage Rune', 'Titan Rune', 'Doom Rune', 'Cataclysm Rune'], mp: 45, cd: 1.0, desc: 'Berserk: more damage and fire rate.' },
  helm:   { names: ['Iron Helm', 'Steel Helm', 'Horned Helm', 'Warlord Helm', 'Dragon Helm', 'Titan Helm'], mp: 40, cd: 0.8, desc: 'Berserk: more damage and fire rate, plus a burst of speed.' },
  seal:      { names: ['Seal of Vows', 'Seal of Mercy', 'Seal of Valor', 'Seal of Glory', 'Seal of Radiance', 'Seal of the Zenith'], mp: 50, cd: 0.8, desc: 'Damaging and Healing for a few seconds, and a burst of healing.' },
  poison:    { names: ['Nightshade Vial', 'Hemlock Flask', 'Viper Venom', 'Wyvern Toxin', 'Basilisk Bile', 'Plague Draught'], mp: 45, cd: 0.6, desc: 'Lobs a flask at your cursor that poisons every foe in the splash.' },
  trap:      { names: ['Snare Trap', 'Spiked Trap', 'Hunter Trap', 'Ironjaw Trap', 'Wyrm Trap', 'Astral Trap'], mp: 45, cd: 0.6, desc: 'Sets a trap at your cursor. It bursts when a foe comes near, damaging and slowing.' },
  orb: { names: ['Clouded Orb', 'Lunar Orb', 'Twilight Orb', 'Ethereal Orb', 'Astral Orb', 'Orb of Stasis'], mp: 50, cd: 0.8, desc: 'Stasis: freezes ordinary foes near your cursor and curses everything there (+25% damage taken).' },
  prism:     { names: ['Glass Prism', 'Quartz Prism', 'Mirror Prism', 'Opal Prism', 'Rainbow Prism', 'Prism of Phantoms'], mp: 45, cd: 1.0, desc: 'Blink toward your cursor, leaving a decoy that draws fire and then explodes.' },
  scepter:   { names: ['Copper Scepter', 'Spark Scepter', 'Storm Scepter', 'Thunder Scepter', 'Tempest Scepter', 'Scepter of Lightning'], mp: 55, cd: 0.7, desc: 'Lightning strikes the foe nearest your cursor and chains to others.' },
  star:      { names: ['Iron Star', 'Steel Star', 'Shadow Star', 'Viper Star', 'Dragon Star', 'Eclipse Star'], mp: 35, cd: 0.4, desc: 'Throws a fan of heavy, piercing stars.' },
  wakizashi: { names: ['Tanto', 'Kodachi', 'Wakizashi', 'Moonlit Wakizashi', 'Crimson Wakizashi', 'Wakizashi of Dawn'], mp: 40, cd: 0.6, desc: 'A flurry of short cuts in front of you, and a moment of Armored.' },
  lute:      { names: ['Plain Lute', 'Traveler Lute', 'Silver Lute', 'Siren Lute', 'Sunlit Lute', 'Lute of Legends'], mp: 55, cd: 1.0, desc: 'A song: Inspired and Healing, and a ring of notes around you.' },
  mace:      { names: ['Bone Mace', 'Spirit Mace', 'Grave Mace', 'Ritual Mace', 'Covenant Mace', 'Mace of the Pact'], mp: 60, cd: 1.0, desc: 'Summons spirits that fight beside you for a few seconds.' },
  sheath:    { names: ['Plain Sheath', 'Lacquer Sheath', 'Silver Sheath', 'Storm Sheath', 'Void Sheath', 'Sheath of Ages'], mp: 40, cd: 0.8, desc: 'Dash to your cursor, untouchable, cutting every foe along the way.' },
  core:      { names: ['Ember Core', 'Cinder Core', 'Magma Core', 'Blaze Core', 'Inferno Core', 'Solar Core'], mp: 50, cd: 0.7, desc: 'Hurls a molten core at your cursor. It bursts on the first foe it meets (or where it lands) and leaves the ground burning.' },
  sigil:     { names: ['Moss Sigil', 'Root Sigil', 'Thorn Sigil', 'Grove Sigil', 'Elder Sigil', 'Sigil of the Wild'], mp: 55, cd: 0.9, desc: 'Grows a grove at your cursor that heals you and entangles foes (slowed, wounded).' },
  skull:  { names: ['Bone Skull', 'Wicked Skull', 'Cursed Skull', 'Lich Skull', 'Dread Skull', 'Void Skull'], mp: 50, cd: 0.7, desc: 'Drains life from enemies near your cursor.' },
};
const ARM = {
  leather: { names: ['Hide Vest', 'Hardened Leather', 'Ranger Leather', 'Drake Leather', 'Wyrmhide', 'Stormhide', 'Dawnweave'], def: 2 },
  robe:    { names: ['Linen Robe', 'Silk Robe', 'Mage Robe', 'Arcane Robe', 'Astral Robe', 'Voidweave', 'Sunthread Robe'], def: 1.5 },
  heavy:   { names: ['Iron Mail', 'Steel Mail', 'Knight Plate', 'Warplate', 'Dragonplate', 'Voidplate', 'Radiant Plate'], def: 3 },
};
const RING_BASE = { hp: 20, mp: 12, atk: 3, def: 3, spd: 3, dex: 3, vit: 3, wis: 3 };
const RING_NAMES = ['Ring of', 'Band of', 'Signet of', 'Seal of', 'Circle of', 'Crown of'];
const RING_STAT_NAME = { hp: 'Health', mp: 'Mana', atk: 'Attack', def: 'Defense', spd: 'Speed', dex: 'Dexterity', vit: 'Vitality', wis: 'Wisdom' };

export const EGG_RARITY = ['Common', 'Uncommon', 'Rare', 'Legendary'];
export const EGG_COLORS = ['#cfd8e3', '#6fcf6f', '#4da6ff', '#ffb347'];

/** Item ids: w:bow:3  a:quiver:2  r:heavy:4  g:atk:1  c:hp  c:mp  p:atk  egg:2 */
/** Enchantment rarities: unslotted items have no enchantments; each slot rolls one enchantment (see enchants.js). */
export const RARITY = [
  { name: 'Unslotted', color: '#8a8a96', slots: 0 }, { name: 'Uncommon', color: '#5fd35f', slots: 1 }, { name: 'Rare', color: '#4da6ff', slots: 2 },
  { name: 'Legendary', color: '#b47cff', slots: 3 }, { name: 'Divine', color: '#ffd34d', slots: 4 },
];
/**
 * Dungeon mods. A portal rolls a tier (or nothing); the tier sets how many modifiers the dungeon gets and how strong
 * they are. Every modifier makes the dungeon harder in one way and pays back in bonus loot or bonus XP.
 */
/**
 * Dungeon grades. 47.5% of portals have no grade; graded portals glow in the grade colour and carry mods.
 * lv = which mod tiers (0 = I ... 3 = IV) the grade rolls; easy = how many player-friendly mods it may include.
 */
export const MOD_TIERS = [
  { t: 'D', p: 0.175, n: 1, lv: [0], easy: 1, color: '#5fd35f' },
  { t: 'C', p: 0.15, n: 1, lv: [1], easy: 1, color: '#4da6ff' },
  { t: 'B', p: 0.125, n: 2, lv: [1, 2], easy: 1, color: '#b47cff' },
  { t: 'A', p: 0.05, n: 3, lv: [2, 3], easy: 0, color: '#ffd34d' },
  { t: 'S', p: 0.025, n: 4, lv: [3], easy: 0, color: '#ff4a4a' },
]; // remaining 47.5%: no grade, no mods
const pct = (v) => +(v * 100).toFixed(2);
const ROMAN = ['I', 'II', 'III', 'IV'];
const X4 = (a) => [a, a * 2, a * 3, a * 4], Z = [0, 0, 1, 2];
const S = (a) => [a, a * 2, a * 3, a * 4]; // stat steps
/**
 * Dungeon mod families, each with tiers I-IV. fx(i) returns effect deltas (fractions, or flat stat points for p*):
 * minHp/bossHp, minDmg/bossDmg, minDef/bossDef (enemy DEF), heal, mana (mana recovery), pots (minion potion drops),
 * lethal (extra damage as a share of current HP), pdef/pspd/pdex/patk/pwis/pvit, dexPct/atkPct.
 * easy marks player-friendly mods; g lists what a mod touches (two mods never touch the same thing).
 */
const fam = (name, easy, g, xp, loot, fx, desc, dust) => ({ name, easy, g, xp, loot, fx, desc, dust: dust || xp.map((v, i) => Math.max(v, loot[i])) }); // harder mods also pay out dust
const D4 = (a) => (i) => a[i];
export const MODS = {
  feebleMin: fam('Feeble Minions', 1, ['minDef'], X4(5), [1, 2, 3, 4], (i) => ({ minDef: -[0.125, 0.25, 0.375, 0.5][i] }), (i) => `Minions have ${[12.5, 25, 37.5, 50][i]}% less DEF`),
  feebleBoss: fam('Feeble Boss', 1, ['bossDef'], X4(5), Z, (i) => ({ bossDef: -[0.125, 0.25, 0.375, 0.5][i] }), (i) => `Bosses have ${[12.5, 25, 37.5, 50][i]}% less DEF`),
  toughMin: fam('Tough Minions', 0, ['minDef'], X4(2), Z, (i) => ({ minDef: [0.2, 0.4, 0.6, 0.8][i] }), (i) => `Minions have ${[20, 40, 60, 80][i]}% more DEF`),
  toughBoss: fam('Tough Boss', 0, ['bossDef'], [0, 0, 0, 0], X4(5), (i) => ({ bossDef: [0.2, 0.4, 0.6, 0.8][i] }), (i) => `Bosses have ${[20, 40, 60, 80][i]}% more DEF`),
  tameMin: fam('Tame Minions', 1, ['minDmg'], X4(5), [1, 2, 3, 4], (i) => ({ minDmg: -[0.1, 0.15, 0.2, 0.25][i] }), (i) => `Minions deal ${[10, 15, 20, 25][i]}% less DMG`),
  tameBoss: fam('Tame Boss', 1, ['bossDmg'], X4(5), Z, (i) => ({ bossDmg: -[0.1, 0.15, 0.2, 0.25][i] }), (i) => `Bosses deal ${[10, 15, 20, 25][i]}% less DMG`),
  ferociousMin: fam('Ferocious Minions', 0, ['minDmg'], X4(2), Z, (i) => ({ minDmg: [0.1, 0.15, 0.2, 0.25][i] }), (i) => `Minions deal ${[10, 15, 20, 25][i]}% more DMG`),
  ferociousBoss: fam('Ferocious Boss', 0, ['bossDmg'], [0, 0, 0, 0], X4(5), (i) => ({ bossDmg: [0.1, 0.15, 0.2, 0.25][i] }), (i) => `Bosses deal ${[10, 15, 20, 25][i]}% more DMG`),
  weakMin: fam('Weak Minions', 1, ['minHp'], X4(5), [1, 2, 3, 4], (i) => ({ minHp: -[0.1, 0.15, 0.2, 0.25][i] }), (i) => `Minions have ${[10, 15, 20, 25][i]}% less HP`),
  weakBoss: fam('Weak Boss', 1, ['bossHp'], X4(5), Z, (i) => ({ bossHp: -[0.1, 0.15, 0.2, 0.25][i] }), (i) => `Bosses have ${[10, 15, 20, 25][i]}% less HP`),
  healthyMin: fam('Healthy Minions', 0, ['minHp'], X4(2), Z, (i) => ({ minHp: [0.1, 0.15, 0.2, 0.25][i] }), (i) => `Minions have ${[10, 15, 20, 25][i]}% more HP`),
  healthyBoss: fam('Healthy Boss', 0, ['bossHp'], [0, 0, 0, 0], X4(5), (i) => ({ bossHp: [0.1, 0.15, 0.2, 0.25][i] }), (i) => `Bosses have ${[10, 15, 20, 25][i]}% more HP`),
  glassMin: fam('Glass Minions', 0, ['minDmg', 'minHp'], X4(2), Z, (i) => ({ minDmg: [0.12, 0.2, 0.28, 0.36][i], minHp: -[0.05, 0.1, 0.15, 0.2][i] }), (i) => `Minions deal ${[12, 20, 28, 36][i]}% more DMG but have ${[5, 10, 15, 20][i]}% less HP`),
  glassBoss: fam('Glass Boss', 0, ['bossDmg', 'bossHp'], [0, 0, 0, 0], X4(6), (i) => ({ bossDmg: [0.12, 0.2, 0.28, 0.36][i], bossHp: -[0.05, 0.1, 0.15, 0.2][i] }), (i) => `Bosses deal ${[12, 20, 28, 36][i]}% more DMG but have ${[5, 10, 15, 20][i]}% less HP`),
  eliteMin: fam('Elite Minions', 0, ['minDmg', 'minHp'], X4(2), X4(2), (i) => ({ minDmg: [0.075, 0.1, 0.125, 0.15][i], minHp: [0.075, 0.1, 0.125, 0.15][i] }), (i) => `Minions have ${[7.5, 10, 12.5, 15][i]}% more HP and deal ${[7.5, 10, 12.5, 15][i]}% more DMG`),
  eliteBoss: fam('Elite Boss', 0, ['bossDmg', 'bossHp'], X4(2), X4(5), (i) => ({ bossDmg: [0.075, 0.1, 0.125, 0.15][i], bossHp: [0.075, 0.1, 0.125, 0.15][i] }), (i) => `Bosses have ${[7.5, 10, 12.5, 15][i]}% more HP and deal ${[7.5, 10, 12.5, 15][i]}% more DMG`),
  anemia: fam('Anemia', 0, ['heal'], [0, 0, 0, 0], X4(6), (i) => ({ heal: -[0.15, 0.2, 0.25, 0.3][i] }), (i) => `Player healing is reduced by ${[15, 20, 25, 30][i]}%`),
  vigorous: fam('Vigorous', 1, ['heal'], X4(2), Z, (i) => ({ heal: [0.15, 0.2, 0.25, 0.3][i] }), (i) => `Player healing is increased by ${[15, 20, 25, 30][i]}%`),
  unprepared: fam('Unprepared', 0, ['pots'], [0, 0, 0, 0], [1, 2, 3, 4], (i) => ({ pots: -[0.25, 0.5, 0.75, 1][i] }), (i) => (i === 3 ? 'Minions cannot drop Health/Mana Potions' : `Minions have a ${[25, 50, 75][i]}% lower chance of dropping Health/Mana Potions`)),
  survivor: fam('Survivor', 1, ['pots'], [0, 0, 0, 0], [1, 2, 3, 4], (i) => ({ pots: [0.25, 0.5, 0.75, 1][i] }), (i) => `Minions have a ${[25, 50, 75, 100][i]}% higher chance of dropping Health/Mana Potions`),
  stoneMin: fam('Stone Minions', 0, ['minDef', 'minDmg'], [1, 2, 3, 4], Z, (i) => ({ minDef: [0.25, 0.5, 0.75, 1][i], minDmg: -[0.05, 0.075, 0.1, 0.125][i] }), (i) => `Minions have ${[25, 50, 75, 100][i]}% more DEF and deal ${[5, 7.5, 10, 12.5][i]}% less DMG`),
  stoneBoss: fam('Stone Boss', 0, ['bossDef', 'bossDmg'], [0, 0, 0, 0], X4(5), (i) => ({ bossDef: [0.25, 0.5, 0.75, 1][i], bossDmg: -[0.05, 0.075, 0.1, 0.125][i] }), (i) => `Bosses have ${[25, 50, 75, 100][i]}% more DEF and deal ${[5, 7.5, 10, 12.5][i]}% less DMG`),
  lethal: fam('Lethal', 0, ['lethal'], X4(2), X4(6), (i) => ({ lethal: [0.0125, 0.025, 0.0375, 0.05][i] }), (i) => `Take additional damage equal to ${[1.25, 2.5, 3.75, 5][i]}% of your current Health from every hit`),
  exposed: fam('Exposed', 0, ['pdef'], [0, 0, 0, 0], X4(6), (i) => ({ pdef: -S(5)[i] }), (i) => `Players have -${S(5)[i]} DEF`),
  frenzied: fam('Frenzied', 0, ['pdex', 'patk'], [4, 8, 12, 15], [1, 2, 3, 4], (i) => ({ dexPct: [0.1, 0.175, 0.25, 0.33][i], atkPct: -[0.05, 0.1, 0.15, 0.2][i] }), (i) => `Players have ${[10, 17.5, 25, 33][i]}% more DEX but ${[5, 10, 15, 20][i]}% less ATT`),
  drained: fam('Drained', 0, ['mana'], [3, 6, 9, 12], X4(6), (i) => ({ mana: -[0.15, 0.2, 0.25, 0.3][i] }), (i) => `Player mana recovery is reduced by ${[15, 20, 25, 30][i]}%`),
  energetic: fam('Energetic', 1, ['mana'], X4(2), Z, (i) => ({ mana: [0.15, 0.2, 0.25, 0.3][i] }), (i) => `Player mana recovery is increased by ${[15, 20, 25, 30][i]}%`),
  resilientMin: fam('Resilient Minions', 0, ['minDef', 'minHp'], [1, 2, 3, 4], Z, (i) => ({ minDef: [0.1, 0.2, 0.3, 0.4][i], minHp: [0.05, 0.1, 0.15, 0.2][i] }), (i) => `Minions have ${[10, 20, 30, 40][i]}% more DEF and ${[5, 10, 15, 20][i]}% more HP`),
  resilientBoss: fam('Resilient Boss', 0, ['bossDef', 'bossHp'], [0, 0, 0, 0], X4(5), (i) => ({ bossDef: [0.1, 0.2, 0.3, 0.4][i], bossHp: [0.05, 0.1, 0.15, 0.2][i] }), (i) => `Bosses have ${[10, 20, 30, 40][i]}% more DEF and ${[5, 10, 15, 20][i]}% more HP`),
  sluggish: fam('Sluggish', 0, ['pspd'], X4(2), X4(6), (i) => ({ pspd: -S(3)[i] }), (i) => `Players have -${S(3)[i]} SPD`),
  speedy: fam('Speedy', 1, ['pspd'], X4(2), Z, (i) => ({ pspd: S(2)[i] }), (i) => `Players have +${S(2)[i]} SPD`),
  armored: fam('Armored', 1, ['pdef'], X4(2), Z, (i) => ({ pdef: S(3)[i] }), (i) => `Players have +${S(3)[i]} DEF`),
  clumsy: fam('Clumsy', 0, ['pdex'], [0, 0, 0, 0], X4(6), (i) => ({ pdex: -S(3)[i] }), (i) => `Players have -${S(3)[i]} DEX`),
  dexterous: fam('Dexterous', 1, ['pdex'], X4(2), Z, (i) => ({ pdex: S(2)[i] }), (i) => `Players have +${S(2)[i]} DEX`),
  weakened: fam('Weak', 0, ['patk'], [0, 0, 0, 0], X4(6), (i) => ({ patk: -S(3)[i] }), (i) => `Players have -${S(3)[i]} ATT`),
  strengthened: fam('Strengthened', 1, ['patk'], X4(2), Z, (i) => ({ patk: S(2)[i] }), (i) => `Players have +${S(2)[i]} ATT`),
  foolish: fam('Foolish', 0, ['pwis'], [0, 0, 0, 0], X4(5), (i) => ({ pwis: -S(4)[i] }), (i) => `Players have -${S(4)[i]} WIS`),
  wise: fam('Wise', 1, ['pwis'], X4(2), Z, (i) => ({ pwis: S(3)[i] }), (i) => `Players have +${S(3)[i]} WIS`),
  apathetic: fam('Apathetic', 0, ['pvit'], X4(2), X4(5), (i) => ({ pvit: -S(4)[i] }), (i) => `Players have -${S(4)[i]} VIT`),
  dustStorm: fam('Dust Storm', 0, ['dust'], [0, 0, 0, 0], [0, 0, 0, 0], (i) => ({ minHp: [0.05, 0.1, 0.15, 0.2][i] }), (i) => `Swirling dust shields the minions: they have ${[5, 10, 15, 20][i]}% more HP`, [15, 25, 35, 50]),
  lively: fam('Lively', 1, ['pvit'], X4(2), Z, (i) => ({ pvit: S(3)[i] }), (i) => `Players have +${S(3)[i]} VIT`),
};
/** Neutral mod values (no grade). */
export const NO_MOD = { minHp: 1, bossHp: 1, minDmg: 1, bossDmg: 1, minDef: 1, bossDef: 1, heal: 1, mana: 1, pots: 1, lethal: 0, pdef: 0, pspd: 0, pdex: 0, patk: 0, pwis: 0, pvit: 0, dexPct: 0, atkPct: 0, loot: 1, xp: 1, dust: 1, hp: 1, dmg: 1, bspd: 1, rate: 1, def: 0, pack: 0, mpCost: 1, burst: 0 };
/** Roll the mods for a grade: no two touch the same thing, and harder grades allow fewer friendly mods. */
export function rollMods(tier, rnd = Math.random) {
  const T = MOD_TIERS.find((m) => m.t === tier), keys = Object.keys(MODS).sort(() => rnd() - 0.5), used = new Set(), picks = []; let easy = 0;
  for (const k of keys) {
    if (picks.length >= T.n) break; const M = MODS[k];
    if (M.g.some((x) => used.has(x)) || (M.easy && easy >= T.easy)) continue;
    M.g.forEach((x) => used.add(x)); if (M.easy) easy++; picks.push([k, T.lv[Math.floor(rnd() * T.lv.length)]]);
  }
  return picks;
}
/** Build rolled mods ([[family, tierIndex], ...]) into one object of effect multipliers. */
export function buildMod(tier, picks) {
  const T = MOD_TIERS.find((m) => m.t === tier), m = { ...NO_MOD, tier, color: T.color, picks, ids: picks.map(([k]) => k), lines: [] };
  let xp = 0, loot = 0, dust = 0;
  for (const [k, i] of picks) {
    const M = MODS[k], fx = M.fx(i); xp += M.xp[i]; loot += M.loot[i]; dust += M.dust[i];
    for (const [f, v] of Object.entries(fx)) m[f] += v;
    const rw = [M.xp[i] ? `+${M.xp[i]}% XP` : '', M.loot[i] ? `+${M.loot[i]}% loot` : '', M.dust[i] ? `+${M.dust[i]}% dust` : ''].filter(Boolean).join(', ');
    m.lines.push({ id: k, name: `${M.name} ${ROMAN[i]}`, desc: M.desc(i), reward: rw, easy: !!M.easy });
  }
  m.pots = Math.max(0, m.pots); m.xp = 1 + xp / 100; m.loot = 1 + loot / 100; m.dust = 1 + dust / 100;
  return m;
}
export const modSummary = (m) => `[${m.tier}] ${m.lines.length} mod${m.lines.length > 1 ? 's' : ''}: +${pct(m.loot - 1)}% loot, +${pct(m.xp - 1)}% XP, +${pct((m.dust ?? 1) - 1)}% dust`;
export const modText = (m) => `${modSummary(m)}. ${m.lines.map((l) => `${l.name}: ${l.desc}${l.reward ? ` (${l.reward})` : ''}`).join('; ')}`;
const cache = {};
export function item(id) {
  if (!id) return null;
  if (cache[id]) return cache[id];
  const at = id.indexOf('@');
  if (at > 0) { // enchanted item: "<base>@<rarity>:<seed>" gets random stat bonuses (slots by rarity)
    const base = item(id.slice(0, at)), [rs, en] = id.slice(at + 1).split('~'), [r, seed] = rs.split(':').map(Number), R = RARITY[r];
    if (!base || !R) return base;
    let st = (seed >>> 0) || 1; const rnd = () => ((st = (Math.imul(st, 1664525) + 1013904223) >>> 0) / 4294967296);
    const bonus = { ...(base.bonus || {}) }, ench = en ? parseEnchants(en) : rollEnchants(base, r, R.slots, rnd); // '~' carries an explicit (rerolled) list
    for (const en of ench) { const st = enchantStats(en); if (st) for (const k in st) bonus[k] = Math.round(((bonus[k] || 0) + st[k]) * 100) / 100; }
    return (cache[id] = { ...base, id, rarity: r, ench, bonus, name: base.unique ? base.name : `${R.name} ${base.name}`, score: Math.min(6, (base.score || 0) + (r >= 3 ? 2 : r >= 2 ? 1 : 0)) });
  }
  const [k, a, b] = id.split(':');
  let it;
  if (k === 'u') {
    const U = UNIQUES[a], base = item(U.base);
    it = { ...base, id, name: U.name, fx: U.fx, desc: U.desc, tpl: U.tpl, unique: true, tier: 6, score: 5, color: U.color || base.color, src: U.src };
    if (base.kind === 'weapon') it.dmg = base.dmg.map((v) => Math.round(v * 1.12));
    if (U.bonus) it.bonus = U.bonus;
    if (U.mp != null) it.mp = U.mp; if (U.cd) it.cd = U.cd; if (U.ubonus) it.ubonus = U.ubonus; if (U.source) it.source = U.source; if (U.wstats) Object.assign(it, U.wstats);
    if (U.derive) it.derive = U.derive; if (U.fishing) it.fishing = U.fishing; if (U.spirit) it.spirit = U.spirit; if (U.icon) it.icon = U.icon;
  } else if (k === 'w') {
    const t = +b, w = WT[a];
    it = { id, kind: 'weapon', wt: a, tier: t, name: w.names[t], shots: w.shots, spread: w.spread, rate: w.rate, range: w.range, spd: w.spd, pierce: w.pierce, shape: w.shape,
      dmg: [Math.round(w.dmg * (1 + t * 0.32) * 0.85), Math.round(w.dmg * (1 + t * 0.32) * 1.15)], color: WEAPON_COLORS[a], score: t }; if (w.wave) it.wave = true;
  } else if (k === 'a') {
    const t = +b, d = AB[a];
    it = { id, kind: 'ability', ab: a, tier: t, name: d.names[t], mp: d.mp + t * 4, cd: d.cd, power: 1 + t * 0.35, desc: d.desc, score: t };
  } else if (k === 'r') {
    const t = +b, d = ARM[a];
    it = { id, kind: 'armor', at: a, tier: t, name: d.names[t], bonus: { def: Math.round(d.def * (t + 1) * 1.6 + (t > 4 ? 3 : 0)), hp: t >= 3 ? (t - 2) * 15 : 0 }, score: t };
  } else if (k === 'g') {
    const t = +b;
    it = { id, kind: 'ring', stat: a, tier: t, name: `${RING_NAMES[t]} ${RING_STAT_NAME[a]}`, bonus: { [a]: RING_BASE[a] * (t + 1) }, score: t };
  } else if (k === 'c') {
    it = a === 'tofu' ? { id, kind: 'consumable', name: 'Tofu Delicacy', heal: 'tofu', color: '#f4ecd8', score: 0, desc: 'Eat it near Umi to start the dance in Leisurely mode (+150 HP and Healing for the fight, fewer phases, lower loot).' }
      : { id, kind: 'consumable', name: a === 'hp' ? 'Health Potion' : 'Mana Potion', heal: a, color: a === 'hp' ? '#e44' : '#48f', score: 0 };
  } else if (k === 'qc') { // a quest chest: open it in the Nexus for that dungeon's boss loot at 1.5x
    const D = DUNGEONS[a]; if (!D) return null;
    it = { id, kind: 'questchest', d: a, name: `${D.name} Quest Chest`, color: D.color, score: 3, desc: `Quest Chest: double-click it in the Nexus to open it. It holds the ${D.name} boss's loot at 1.5x value (one and a half times a normal boss drop), plus 1.5x its dust.` };
  } else if (k === 'key') {
    const D = DUNGEONS[a]; if (!D) return null;
    it = { id, kind: 'key', d: a, name: `${D.name} Key`, color: D.color, score: 2, desc: `Key: double-click in the Realm or the Nexus to open a portal to the ${D.name}. The portal rolls its grade and mods like any other.` };
  } else if (k === 'p') {
    it = { id, kind: 'potion', stat: a, name: `Potion of ${RING_STAT_NAME[a]}`, color: '#c46cff', score: 3 };
  } else if (k === 'egg') {
    it = { id, kind: 'egg', tier: +a, name: `${EGG_RARITY[+a]} Pet Egg`, color: EGG_COLORS[+a], score: 3 + +a };
  }
  return (cache[id] = it);
}
export const lootValue = (id) => { const i = item(id); return i ? (i.tier ?? 0) + 1 : 1; };

export function canEquip(slot, id, cls) {
  const it = item(id), C = CLASSES[cls];
  if (!it) return true;
  return [it.kind === 'weapon' && it.wt === C.weapon, it.kind === 'ability' && it.ab === C.ability, it.kind === 'armor' && it.at === C.armor, it.kind === 'ring'][slot];
}

export function startingKit(cls) {
  const C = CLASSES[cls];
  return [`w:${C.weapon}:0`, `a:${C.ability}:0`, `r:${C.armor}:0`, null];
}

/** ---------------- Enemies ---------------- */
// ai: chase | orbit | wander | charge | turret ; shoot patterns: {k:'aim'|'ring'|'spiral'|'summon', n, spread, dmg, spd, cd, range}
const E = (id, name, o) => ({ id, name, hp: 40, def: 0, spd: 2.5, dmg: 10, r: 0.45, xp: 10, lt: 0, ai: 'chase', shoot: [], range: 8, ...o });
export const ENEMIES = {
  slime:   E('slime', 'Gel Slime', { hp: 90, spd: 1.4, dmg: 8, xp: 6, ai: 'wander', pal: ['#59c36a', '#2f8f45'] }),
  crab:    E('crab', 'Shore Crab', { hp: 70, def: 4, spd: 2.2, dmg: 10, xp: 8, pal: ['#e07a4f', '#a54d2a'] }),
  gull:    E('gull', 'Reef Gull', { hp: 90, spd: 3.6, dmg: 7, xp: 6, ai: 'orbit', pal: ['#dfe6ee', '#8b98a6'], shoot: [{ k: 'aim', n: 1, dmg: 8, spd: 7, cd: 2.2 }] }),
  goblin:  E('goblin', 'Moss Goblin', { hp: 230, def: 2, spd: 2.8, dmg: 14, xp: 20, lt: 1, ai: 'orbit', pal: ['#7da63a', '#4c6b1f'], shoot: [{ k: 'aim', n: 1, dmg: 16, spd: 8, cd: 1.4 }] }),
  wolf:    E('wolf', 'Ash Wolf', { hp: 240, spd: 3.2, dmg: 20, xp: 24, lt: 1, ai: 'charge', pal: ['#9aa0a6', '#5b6168'] }),
  imp:     E('imp', 'Cinder Imp', { hp: 240, spd: 3.0, dmg: 12, xp: 20, lt: 1, ai: 'orbit', pal: ['#ff6a3d', '#9a2a12'], shoot: [{ k: 'aim', n: 2, spread: 14, dmg: 14, spd: 8, cd: 1.6 }] }),
  ogre:    E('ogre', 'Hill Ogre', { hp: 750, def: 8, spd: 1.9, dmg: 34, r: 0.7, xp: 55, lt: 2, pal: ['#b98a5a', '#6e4b2a'] }),
  wisp:    E('wisp', 'Marsh Wisp', { hp: 820, spd: 3.4, dmg: 14, xp: 50, lt: 2, ai: 'orbit', pal: ['#7fe3ff', '#2b8fb3'], shoot: [{ k: 'ring', n: 8, dmg: 18, spd: 5, cd: 2.4 }] }),
  spider:  E('spider', 'Gloom Spider', { hp: 800, def: 3, spd: 2.8, dmg: 20, xp: 55, lt: 2, ai: 'orbit', pal: ['#3a2d4a', '#8c5ac8'], shoot: [{ k: 'aim', n: 3, spread: 18, dmg: 22, spd: 9, cd: 1.5 }] }),
  golem:   E('golem', 'Stone Golem', { hp: 1590, def: 16, spd: 1.5, dmg: 50, r: 0.85, xp: 130, lt: 3, ai: 'chase', pal: ['#8d8d96', '#52525c'], shoot: [{ k: 'ring', n: 10, dmg: 35, spd: 6, cd: 3.2 }] }),
  wraith:  E('wraith', 'Hollow Wraith', { hp: 950, def: 5, spd: 3.6, dmg: 24, xp: 110, lt: 3, ai: 'orbit', pal: ['#bcd0e8', '#4a5d7a'], shoot: [{ k: 'aim', n: 3, spread: 12, dmg: 30, spd: 10, cd: 1.1 }] }),
  drake:   E('drake', 'Ridge Drake', { hp: 2030, def: 10, spd: 2.8, dmg: 38, r: 0.7, xp: 140, lt: 4, ai: 'charge', pal: ['#d24b4b', '#7a1f1f'], shoot: [{ k: 'aim', n: 5, spread: 40, dmg: 34, spd: 9, cd: 2.0 }] }),
  dknight: E('dknight', 'Doom Knight', { hp: 3140, def: 22, spd: 2.6, dmg: 60, r: 0.7, xp: 260, lt: 4, pal: ['#44304f', '#c25cff'], shoot: [{ k: 'aim', n: 3, spread: 16, dmg: 55, spd: 11, cd: 1.3 }] }),
  horror:  E('horror', 'Eye Horror', { hp: 3950, def: 12, spd: 2.0, dmg: 40, r: 0.8, xp: 240, lt: 5, ai: 'orbit', pal: ['#8e2bd1', '#f5e04a'], shoot: [{ k: 'ring', n: 14, dmg: 50, spd: 6, cd: 2.2 }, { k: 'spiral', n: 3, dmg: 40, spd: 7, cd: 0.25 }] }),
  seraph:  E('seraph', 'Fallen Seraph', { hp: 3790, def: 18, spd: 3.0, dmg: 55, r: 0.75, xp: 340, lt: 5, ai: 'orbit', pal: ['#f5f0c8', '#8d7a2b'], shoot: [{ k: 'aim', n: 5, spread: 30, dmg: 60, spd: 12, cd: 1.5 }] }),
  // minions / dungeon-only
  bone:    E('bone', 'Bone Walker', { hp: 760, def: 4, spd: 2.8, dmg: 22, xp: 30, lt: 2, pal: ['#e6e0c8', '#8a8470'] }),
  bat:     E('bat', 'Crypt Bat', { hp: 580, spd: 4.2, dmg: 14, xp: 18, lt: 1, ai: 'charge', pal: ['#6d5a8c', '#32284a'] }),
  larva:   E('larva', 'Hive Larva', { hp: 1280, spd: 2.4, dmg: 22, xp: 26, lt: 2, pal: ['#d6c24a', '#8a7a1f'] }),
  wasp:    E('wasp', 'Hive Wasp', { hp: 1630, spd: 3.8, dmg: 16, xp: 40, lt: 3, ai: 'orbit', pal: ['#f2c230', '#2b2b2b'], shoot: [{ k: 'aim', n: 1, dmg: 28, spd: 11, cd: 0.9 }] }),
  priest:  E('priest', 'Sunken Priest', { hp: 2810, def: 8, spd: 2.4, dmg: 30, xp: 90, lt: 4, ai: 'orbit', pal: ['#3fb6b0', '#14605c'], shoot: [{ k: 'ring', n: 12, dmg: 40, spd: 6, cd: 2.0 }] }),
  voidling:E('voidling', 'Voidling', { hp: 4750, def: 10, spd: 3.4, dmg: 45, xp: 120, lt: 5, ai: 'charge', pal: ['#2a1a40', '#a64dff'], shoot: [{ k: 'aim', n: 2, spread: 10, dmg: 55, spd: 12, cd: 1.2 }] }),
  thief:   E('thief', 'Loot Imp', { hp: 1720, def: 8, spd: 4.2, dmg: 0, r: 0.5, xp: 200, lt: 4, ai: 'flee', thief: 1, pal: ['#f2c230', '#7a4f12'] }),
  // bosses
  gorgon:  E('gorgon', 'Gorgon Queen', { boss: 1, hp: 20140, def: 16, spd: 2.2, dmg: 50, r: 1.2, xp: 1200, lt: 4, ai: 'orbit', pal: ['#4fae6a', '#e8d54a'], shoot: [{ k: 'aim', n: 5, spread: 40, dmg: 45, spd: 9, cd: 1.4 }, { k: 'ring', n: 16, dmg: 40, spd: 6, cd: 3.0 }, { k: 'summon', e: 'spider', n: 2, cd: 7 }] }),
  colossus:E('colossus', 'Magma Colossus', { boss: 1, hp: 35450, def: 22, spd: 1.8, dmg: 70, r: 1.4, xp: 2400, lt: 5, ai: 'chase', pal: ['#ff7a2a', '#4a1a0a'], shoot: [{ k: 'ring', n: 20, dmg: 55, spd: 6, cd: 2.4 }, { k: 'spiral', n: 4, dmg: 45, spd: 8, cd: 0.2 }, { k: 'summon', e: 'imp', n: 3, cd: 6 }] }),
  warlord: E('warlord', 'The Mad Warlord', { boss: 1, hp: 58890, def: 28, spd: 2.4, dmg: 90, r: 1.5, xp: 6000, lt: 6, ai: 'orbit', pal: ['#c0c0d8', '#7a1fc0'], shoot: [{ k: 'aim', n: 7, spread: 50, dmg: 70, spd: 11, cd: 1.0 }, { k: 'ring', n: 24, dmg: 60, spd: 7, cd: 2.2 }, { k: 'spiral', n: 5, dmg: 55, spd: 9, cd: 0.18 }, { k: 'summon', e: 'dknight', n: 2, cd: 8 }] }),
  lich:    E('lich', 'Crypt Lich', { boss: 1, hp: 18220, def: 12, spd: 2.0, dmg: 40, r: 1.1, xp: 1000, lt: 3, ai: 'orbit', pal: ['#8cc8b0', '#2b4a60'], shoot: [{ k: 'aim', n: 3, spread: 20, dmg: 40, spd: 10, cd: 1.0 }, { k: 'ring', n: 14, dmg: 38, spd: 6, cd: 2.6 }, { k: 'summon', e: 'bone', n: 3, cd: 6 }] }),
  brood:   E('brood', 'Brood Mother', { boss: 1, hp: 30070, def: 14, spd: 2.4, dmg: 55, r: 1.3, xp: 1800, lt: 4, ai: 'chase', pal: ['#e8c234', '#4a3a0a'], shoot: [{ k: 'spiral', n: 3, dmg: 40, spd: 8, cd: 0.22 }, { k: 'summon', e: 'wasp', n: 4, cd: 5 }] }),
  tideseraph: E('tideseraph', 'Tide Seraph', { boss: 1, hp: 44780, def: 20, spd: 2.6, dmg: 70, r: 1.3, xp: 3000, lt: 5, ai: 'orbit', pal: ['#68e0e8', '#1a4a6a'], shoot: [{ k: 'aim', n: 5, spread: 36, dmg: 60, spd: 11, cd: 1.0 }, { k: 'ring', n: 22, dmg: 55, spd: 6, cd: 2.4 }, { k: 'summon', e: 'priest', n: 2, cd: 8 }] }),
  forgemaster: E('forgemaster', 'Forge Tyrant', { boss: 1, hp: 43400, def: 24, spd: 2.2, dmg: 80, r: 1.4, xp: 2800, lt: 5, ai: 'chase', pal: ['#ff7a2a', '#3a1a10'], shoot: [{ k: 'aim', n: 5, spread: 36, dmg: 60, spd: 11, cd: 1.1 }, { k: 'ring', n: 20, dmg: 55, spd: 6, cd: 2.4 }, { k: 'summon', e: 'imp', n: 4, cd: 6 }] }),
  bogtitan: E('bogtitan', 'Bog Titan', { boss: 1, hp: 29470, def: 16, spd: 1.8, dmg: 55, r: 1.4, xp: 1900, lt: 4, ai: 'orbit', pal: ['#6b8f3a', '#2a3a14'], shoot: [{ k: 'aim', n: 3, spread: 20, dmg: 45, spd: 9, cd: 1.2 }, { k: 'spiral', n: 3, dmg: 40, spd: 7, cd: 0.24 }, { k: 'summon', e: 'slime', n: 4, cd: 5 }] }),
  wailer:  E('wailer', 'Wailing Ghost', { hp: 4130, def: 6, spd: 3.2, dmg: 22, xp: 90, lt: 4, ai: 'orbit', pal: ['#cfe0ff', '#5a6a9a'], shoot: [{ k: 'aim', n: 3, spread: 16, dmg: 40, spd: 10, cd: 1.3 }] }),
  shackle: E('shackle', 'Shackle Wraith', { hp: 4690, def: 12, spd: 0, dmg: 40, r: 0.7, xp: 130, lt: 5, ai: 'turret', pal: ['#6a6f80', '#2a2d38'], shoot: [{ k: 'ring', n: 12, dmg: 45, spd: 6, cd: 2.2 }] }),
  jailer:  E('jailer', 'Spectral Jailer', { hp: 4640, def: 14, spd: 2.6, dmg: 55, r: 0.7, xp: 180, lt: 5, ai: 'orbit', pal: ['#e0e8ff', '#3a4a7a'], shoot: [{ k: 'aim', n: 4, spread: 24, dmg: 55, spd: 11, cd: 1.2 }] }),
  sparkling: E('sparkling', 'Spark Sprite', { hp: 4270, spd: 4.6, dmg: 18, r: 0.3, xp: 14, lt: 4, ai: 'charge', pal: ['#d9ff8a', '#6fbf3a'] }),
  bloomling: E('bloomling', 'Bloomling', { hp: 4130, def: 6, spd: 2.4, dmg: 20, xp: 100, lt: 4, ai: 'orbit', pal: ['#ff9ad0', '#9a3a70'], shoot: [{ k: 'ring', n: 10, dmg: 40, spd: 5, cd: 2.4 }] }),
  thistle: E('thistle', 'Thistle Guard', { hp: 4690, def: 12, spd: 2.6, dmg: 50, r: 0.7, xp: 170, lt: 5, pal: ['#7ab04a', '#2a4a20'], shoot: [{ k: 'aim', n: 5, spread: 34, dmg: 50, spd: 10, cd: 1.5 }] }),
  crystal: E('crystal', 'Warding Crystal', { hp: 4420, def: 10, spd: 0, dmg: 0, r: 0.6, xp: 300, lt: 3, ai: 'turret', pal: ['#8ad8ff', '#2a6a9a'], shoot: [{ k: 'aim', n: 2, spread: 12, dmg: 45, spd: 10, cd: 1.4 }] }),
  obelisk: E('obelisk', 'Sentinel Obelisk', { boss: 1, hp: 21730, def: 30, spd: 0, dmg: 0, r: 1.0, xp: 2500, lt: 5, ai: 'turret', pal: ['#b0a8d8', '#3a3560'], shoot: [{ k: 'ring', n: 18, dmg: 55, spd: 6, cd: 2.2 }, { k: 'aim', n: 3, spread: 20, dmg: 60, spd: 11, cd: 1.3 }] }),
  hollowwarden: E('hollowwarden', 'Hollow Warden', { boss: 1, hp: 64030, def: 26, spd: 2.4, dmg: 80, r: 1.4, xp: 4200, lt: 6, ai: 'orbit', pal: ['#cfe0ff', '#2a3560'], shoot: [{ k: 'aim', n: 5, spread: 36, dmg: 65, spd: 12, cd: 1.0 }, { k: 'ring', n: 22, dmg: 55, spd: 6, cd: 2.4 }, { k: 'spiral', n: 3, dmg: 45, spd: 8, cd: 0.22 }, { k: 'summon', e: 'wailer', n: 3, cd: 7 }] }),
  gloamqueen: E('gloamqueen', 'Gloam Queen', { boss: 1, hp: 65600, def: 22, spd: 2.8, dmg: 80, r: 1.4, xp: 4400, lt: 6, ai: 'orbit', pal: ['#c8ff7a', '#3a6a30'], shoot: [{ k: 'aim', n: 7, spread: 44, dmg: 55, spd: 11, cd: 1.1 }, { k: 'ring', n: 24, dmg: 50, spd: 6, cd: 2.2 }, { k: 'summon', e: 'sparkling', n: 8, cd: 5 }] }),
  sentry:  E('sentry', 'Citadel Sentry', { hp: 4590, def: 16, spd: 0, dmg: 0, r: 0.6, xp: 140, lt: 5, ai: 'turret', pal: ['#9a9ab0', '#3a3a50'], shoot: [{ k: 'aim', n: 2, spread: 10, dmg: 60, spd: 13, cd: 1.0 }] }),
  halberdier: E('halberdier', 'Halberdier', { hp: 4480, def: 20, spd: 2.8, dmg: 70, r: 0.7, xp: 200, lt: 5, ai: 'charge', pal: ['#b0b0c0', '#50506a'] }),
  bannerman: E('bannerman', 'Bannerman', { hp: 4690, def: 12, spd: 2.4, dmg: 30, xp: 160, lt: 5, ai: 'orbit', pal: ['#d9482b', '#5a1a10'], shoot: [{ k: 'ring', n: 12, dmg: 50, spd: 6, cd: 2.2 }] }),
  marshal: E('marshal', 'Citadel Marshal', { boss: 1, hp: 62460, def: 30, spd: 2.4, dmg: 90, r: 1.4, xp: 4600, lt: 6, ai: 'chase', pal: ['#c0c0d8', '#3a3a60'], shoot: [{ k: 'aim', n: 5, spread: 30, dmg: 70, spd: 13, cd: 0.9 }, { k: 'ring', n: 20, dmg: 60, spd: 7, cd: 2.4 }, { k: 'summon', e: 'halberdier', n: 2, cd: 8 }] }),
  frostling: E('frostling', 'Frostling', { hp: 4270, spd: 3.4, dmg: 20, xp: 70, lt: 4, ai: 'charge', pal: ['#d0f0ff', '#5a9ac8'] }),
  iceguard: E('iceguard', 'Ice Guard', { hp: 4590, def: 16, spd: 2.2, dmg: 55, r: 0.7, xp: 170, lt: 5, pal: ['#a0d0f0', '#3a6a9a'], shoot: [{ k: 'aim', n: 3, spread: 18, dmg: 55, spd: 10, cd: 1.4 }] }),
  rimecaster: E('rimecaster', 'Rime Caster', { hp: 4800, def: 8, spd: 2.6, dmg: 25, xp: 130, lt: 5, ai: 'orbit', pal: ['#e8f8ff', '#4a7aa8'], shoot: [{ k: 'ring', n: 14, dmg: 45, spd: 5, cd: 2.0 }] }),
  rimewyrm: E('rimewyrm', 'Rime Wyrm', { boss: 1, hp: 64820, def: 24, spd: 3.0, dmg: 85, r: 1.5, xp: 4400, lt: 6, ai: 'orbit', pal: ['#bfe8ff', '#2a5a8a'], shoot: [{ k: 'aim', n: 6, spread: 40, dmg: 60, spd: 11, cd: 1.0 }, { k: 'spiral', n: 4, dmg: 45, spd: 8, cd: 0.2 }, { k: 'summon', e: 'frostling', n: 5, cd: 6 }] }),
  nest:    E('nest', 'Monster Nest', { hp: 3020, def: 10, spd: 0, dmg: 0, r: 0.8, xp: 150, lt: 3, ai: 'turret', nest: 1, pal: ['#8a6a4a', '#3a2a1a'] }),
  stump:   E('stump', 'Hollow Stump', { piece: 1, hp: 1280, def: 8, spd: 0, dmg: 0, r: 0.7, xp: 120, lt: 2, ai: 'turret', pal: ['#6a8a3a', '#2a3a14'], shoot: [{ k: 'ring', n: 8, dmg: 25, spd: 5, cd: 3 }] }),
  brazier: E('brazier', 'Ember Brazier', { piece: 1, hp: 3310, def: 12, spd: 0, dmg: 0, r: 0.7, xp: 200, lt: 3, ai: 'turret', pal: ['#ff9a3a', '#6a2a10'], shoot: [{ k: 'aim', n: 3, spread: 20, dmg: 38, spd: 9, cd: 1.5 }] }),
  pod:     E('pod', 'Spore Pod', { piece: 1, hp: 3400, def: 10, spd: 0, dmg: 0, r: 0.7, xp: 200, lt: 3, ai: 'turret', pal: ['#9ad06a', '#3a5a2a'], shoot: [{ k: 'ring', n: 10, dmg: 30, spd: 5, cd: 2.6 }] }),
  cairn:   E('cairn', 'Warding Cairn', { piece: 1, hp: 5510, def: 22, spd: 0, dmg: 0, r: 0.8, xp: 320, lt: 4, ai: 'turret', pal: ['#a0a0b0', '#50505e'], shoot: [{ k: 'aim', n: 4, spread: 24, dmg: 50, spd: 11, cd: 1.5 }] }),
  rod:     E('rod', 'Storm Rod', { piece: 1, hp: 5850, def: 16, spd: 0, dmg: 0, r: 0.6, xp: 280, lt: 4, ai: 'turret', pal: ['#bfe6ff', '#3a6a9a'], shoot: [{ k: 'spiral', n: 2, dmg: 40, spd: 8, cd: 0.3 }, { k: 'aim', n: 2, spread: 10, dmg: 45, spd: 11, cd: 1.6 }] }),
  soulflame: E('soulflame', 'Soul Brazier', { piece: 1, hp: 5290, def: 26, spd: 0, dmg: 0, r: 0.8, xp: 420, lt: 5, ai: 'turret', pal: ['#c8a8ff', '#4a2a7a'], shoot: [{ k: 'ring', n: 14, dmg: 55, spd: 6, cd: 2.4 }, { k: 'aim', n: 3, spread: 16, dmg: 60, spd: 12, cd: 1.6 }] }),
  thornmother: E('thornmother', 'Thornmother', { boss: 1, hp: 5370, def: 14, spd: 2.2, dmg: 40, r: 1.2, xp: 900, lt: 4, ai: 'orbit', pal: ['#5aa04a', '#e8d54a'], shoot: [{ k: 'aim', n: 5, spread: 40, dmg: 38, spd: 9, cd: 1.3 }, { k: 'ring', n: 14, dmg: 34, spd: 5, cd: 3 }, { k: 'summon', e: 'slime', n: 3, cd: 7 }] }),
  behemoth: E('behemoth', 'Cinder Behemoth', { boss: 1, hp: 14770, def: 20, spd: 2.0, dmg: 60, r: 1.4, xp: 1600, lt: 5, ai: 'chase', pal: ['#ff8a3a', '#4a1a0a'], shoot: [{ k: 'ring', n: 18, dmg: 48, spd: 6, cd: 2.4 }, { k: 'aim', n: 3, spread: 20, dmg: 50, spd: 10, cd: 1.4 }, { k: 'summon', e: 'imp', n: 3, cd: 6 }] }),
  hydra:   E('hydra', 'Marsh Hydra', { boss: 1, hp: 15660, def: 16, spd: 2.4, dmg: 50, r: 1.3, xp: 1500, lt: 4, ai: 'orbit', pal: ['#6a9a5a', '#2a3a2a'], shoot: [{ k: 'spiral', n: 3, dmg: 40, spd: 8, cd: 0.22 }, { k: 'aim', n: 3, spread: 20, dmg: 44, spd: 10, cd: 1.3 }, { k: 'summon', e: 'spider', n: 2, cd: 8 }] }),
  passtitan: E('passtitan', 'Pass Titan', { boss: 1, hp: 25910, def: 28, spd: 1.8, dmg: 75, r: 1.5, xp: 2300, lt: 5, ai: 'chase', pal: ['#9a9aa8', '#3a3a48'], shoot: [{ k: 'aim', n: 4, spread: 24, dmg: 60, spd: 11, cd: 1.1 }, { k: 'ring', n: 20, dmg: 50, spd: 6, cd: 2.6 }, { k: 'summon', e: 'golem', n: 1, cd: 10 }] }),
  herald:  E('herald', 'Storm Herald', { boss: 1, hp: 27570, def: 22, spd: 3.0, dmg: 60, r: 1.2, xp: 2000, lt: 5, ai: 'orbit', pal: ['#bfe6ff', '#2a5a8a'], shoot: [{ k: 'aim', n: 6, spread: 44, dmg: 52, spd: 12, cd: 1.0 }, { k: 'spiral', n: 4, dmg: 42, spd: 8, cd: 0.2 }, { k: 'ring', n: 16, dmg: 46, spd: 6, cd: 2.6 }] }),
  revenant: E('revenant', 'Throne Revenant', { boss: 1, hp: 25350, def: 30, spd: 2.4, dmg: 90, r: 1.5, xp: 3600, lt: 6, ai: 'orbit', pal: ['#d0c0f0', '#3a2060'], shoot: [{ k: 'aim', n: 7, spread: 50, dmg: 70, spd: 12, cd: 1.0 }, { k: 'ring', n: 24, dmg: 58, spd: 7, cd: 2.2 }, { k: 'spiral', n: 5, dmg: 55, spd: 9, cd: 0.18 }, { k: 'summon', e: 'dknight', n: 2, cd: 8 }] }),
  coral:   E('coral', 'Coral Spire', { piece: 1, hp: 590, def: 6, spd: 0, dmg: 0, r: 0.7, xp: 100, lt: 1, ai: 'turret', pal: ['#ff9ab0', '#a04a60'], shoot: [{ k: 'ring', n: 8, dmg: 20, spd: 5, cd: 3 }] }),
  windtotem: E('windtotem', 'Wind Totem', { piece: 1, hp: 590, def: 6, spd: 0, dmg: 0, r: 0.7, xp: 110, lt: 1, ai: 'turret', pal: ['#dfe6ee', '#7a8a9a'], shoot: [{ k: 'aim', n: 2, spread: 14, dmg: 22, spd: 9, cd: 1.6 }] }),
  warren:  E('warren', 'Warren Mound', { piece: 1, hp: 1280, def: 8, spd: 0, dmg: 0, r: 0.7, xp: 150, lt: 2, ai: 'turret', pal: ['#8a6a3a', '#3a2a14'], shoot: [{ k: 'aim', n: 3, spread: 24, dmg: 30, spd: 9, cd: 1.6 }] }),
  kindle:  E('kindle', 'Kindle Pillar', { piece: 1, hp: 1280, def: 8, spd: 0, dmg: 0, r: 0.7, xp: 160, lt: 2, ai: 'turret', pal: ['#ff7a3a', '#7a2a10'], shoot: [{ k: 'ring', n: 10, dmg: 28, spd: 5, cd: 2.8 }] }),
  bonetotem: E('bonetotem', 'Bone Totem', { piece: 1, hp: 3220, def: 14, spd: 0, dmg: 0, r: 0.7, xp: 240, lt: 3, ai: 'turret', pal: ['#e6e0c8', '#7a7460'], shoot: [{ k: 'aim', n: 4, spread: 30, dmg: 42, spd: 10, cd: 1.5 }] }),
  cocoon:  E('cocoon', 'Web Cocoon', { piece: 1, hp: 3400, def: 10, spd: 0, dmg: 0, r: 0.7, xp: 230, lt: 3, ai: 'turret', pal: ['#d8d0f0', '#5a4a8a'], shoot: [{ k: 'ring', n: 10, dmg: 34, spd: 5, cd: 2.6 }] }),
  idol:    E('idol', 'Serpent Idol', { piece: 1, hp: 3220, def: 14, spd: 0, dmg: 0, r: 0.7, xp: 260, lt: 3, ai: 'turret', pal: ['#4aae6a', '#1a5a30'], shoot: [{ k: 'aim', n: 3, spread: 16, dmg: 44, spd: 10, cd: 1.4 }] }),
  vent:    E('vent', 'Lava Vent', { piece: 1, hp: 5630, def: 20, spd: 0, dmg: 0, r: 0.7, xp: 340, lt: 4, ai: 'turret', pal: ['#ff6a2a', '#4a1a0a'], shoot: [{ k: 'ring', n: 14, dmg: 52, spd: 6, cd: 2.4 }] }),
  pylon:   E('pylon', 'Doom Pylon', { piece: 1, hp: 9030, def: 30, spd: 0, dmg: 0, r: 0.8, xp: 500, lt: 5, ai: 'turret', pal: ['#c8c8f0', '#4a4a8a'], shoot: [{ k: 'ring', n: 16, dmg: 60, spd: 6, cd: 2.2 }, { k: 'aim', n: 3, spread: 16, dmg: 65, spd: 12, cd: 1.5 }] }),
  matriarch: E('matriarch', 'Reef Matriarch', { boss: 1, hp: 2660, def: 8, spd: 2.4, dmg: 25, r: 1.1, xp: 400, lt: 2, ai: 'chase', pal: ['#ff8a6a', '#8a2a1a'], shoot: [{ k: 'aim', n: 3, spread: 24, dmg: 24, spd: 8, cd: 1.5 }, { k: 'ring', n: 10, dmg: 22, spd: 5, cd: 3 }, { k: 'summon', e: 'crab', n: 3, cd: 7 }] }),
  roc:     E('roc', 'Cliff Roc', { boss: 1, hp: 2660, def: 8, spd: 3.2, dmg: 30, r: 1.1, xp: 450, lt: 2, ai: 'orbit', pal: ['#e8eef6', '#6a7a8a'], shoot: [{ k: 'aim', n: 5, spread: 36, dmg: 26, spd: 10, cd: 1.3 }, { k: 'summon', e: 'gull', n: 4, cd: 6 }] }),
  warrenking: E('warrenking', 'Warren King', { boss: 1, hp: 5710, def: 12, spd: 2.4, dmg: 40, r: 1.2, xp: 700, lt: 3, ai: 'chase', pal: ['#a0c040', '#3a4a10'], shoot: [{ k: 'aim', n: 4, spread: 30, dmg: 34, spd: 9, cd: 1.3 }, { k: 'ring', n: 12, dmg: 30, spd: 5, cd: 3 }, { k: 'summon', e: 'goblin', n: 4, cd: 6 }] }),
  stag:    E('stag', 'Blaze Stag', { boss: 1, hp: 5710, def: 12, spd: 3.0, dmg: 45, r: 1.2, xp: 800, lt: 3, ai: 'charge', pal: ['#ff9a4a', '#7a2a10'], shoot: [{ k: 'ring', n: 14, dmg: 34, spd: 6, cd: 2.6 }, { k: 'summon', e: 'imp', n: 3, cd: 7 }] }),
  chieftain: E('chieftain', 'Ogre Chieftain', { boss: 1, hp: 14770, def: 20, spd: 2.0, dmg: 65, r: 1.4, xp: 1400, lt: 4, ai: 'chase', pal: ['#c8985a', '#5a3a1a'], shoot: [{ k: 'aim', n: 3, spread: 18, dmg: 52, spd: 10, cd: 1.4 }, { k: 'ring', n: 16, dmg: 44, spd: 6, cd: 2.8 }, { k: 'summon', e: 'ogre', n: 2, cd: 8 }] }),
  weaver:  E('weaver', 'Thicket Weaver', { boss: 1, hp: 16110, def: 14, spd: 2.6, dmg: 50, r: 1.3, xp: 1300, lt: 4, ai: 'orbit', pal: ['#8a6ac8', '#2a1a4a'], shoot: [{ k: 'spiral', n: 3, dmg: 38, spd: 8, cd: 0.22 }, { k: 'aim', n: 3, spread: 20, dmg: 44, spd: 10, cd: 1.3 }, { k: 'summon', e: 'spider', n: 3, cd: 7 }] }),
  sovpillar: E('sovpillar', 'Ember Pillar', { hp: 11210, def: 20, spd: 0, dmg: 0, r: 0.7, xp: 300, lt: 5, ai: 'turret', pal: ['#ff9a6a', '#4a1a14'], shoot: [{ k: 'aim', n: 2, spread: 12, dmg: 55, spd: 11, cd: 1.4 }] }),
  sovereign: E('sovereign', 'The Ashen Sovereign', { boss: 1, hp: 137840, def: 34, spd: 2.2, dmg: 100, r: 1.6, xp: 12000, lt: 6, ai: 'orbit', pal: ['#ff8a5a', '#2a0f1a'], shoot: [],
    phases: [
      { below: 1.0, shoot: [{ k: 'aim', n: 5, spread: 36, dmg: 70, spd: 12, cd: 1.1, ap: true }, { k: 'ring', n: 20, dmg: 60, spd: 6, cd: 2.4, wave: true, st: ['slowed', 2] }] },
      { below: 0.66, shoot: [{ k: 'spiral', n: 4, dmg: 60, spd: 8, cd: 0.2 }, { k: 'aim', n: 7, spread: 50, dmg: 75, spd: 13, cd: 1.0, ap: true }, { k: 'summon', e: 'dknight', n: 2, cd: 7 }] },
      { below: 0.33, shoot: [{ k: 'ring', n: 28, dmg: 70, spd: 7, cd: 1.8, wave: true }, { k: 'spiral', n: 6, dmg: 65, spd: 9, cd: 0.16, st: ['bleeding', 3] }, { k: 'aim', n: 9, spread: 60, dmg: 80, spd: 14, cd: 0.9, ap: true }, { k: 'summon', e: 'voidling', n: 3, cd: 6 }] },
    ] }),
  reveler: E('reveler', 'Masked Reveler', { hp: 820, def: 10, spd: 2.8, dmg: 30, xp: 110, lt: 5, ai: 'orbit', pal: ['#c070e0', '#3a1a5a'], shoot: [{ k: 'aim', n: 2, spread: 14, dmg: 48, spd: 11, cd: 1.3 }] }),
  fireworker: E('fireworker', 'Firework Cart', { hp: 4690, def: 12, spd: 0, dmg: 0, r: 0.7, xp: 150, lt: 5, ai: 'turret', pal: ['#ff8a5a', '#5a2a1a'], shoot: [{ k: 'ring', n: 12, dmg: 46, spd: 6, cd: 2.2 }, { k: 'aim', n: 2, spread: 12, dmg: 50, spd: 11, cd: 1.5 }] }),
  lanternwisp: E('lanternwisp', 'Lantern Wisp', { hp: 4910, def: 4, spd: 3.6, dmg: 20, xp: 90, lt: 5, ai: 'orbit', pal: ['#ffe08a', '#c07a20'], shoot: [{ k: 'ring', n: 8, dmg: 38, spd: 5, cd: 2.4 }] }),
  puppet: E('puppet', 'Wooden Puppet', { hp: 4590, def: 16, spd: 3.0, dmg: 60, r: 0.7, xp: 190, lt: 5, ai: 'charge', pal: ['#c09060', '#4a3020'] }),
  wagon: E('wagon', 'Festival Wagon', { hp: 2940, def: 12, spd: 0, dmg: 0, r: 1.0, xp: 700, lt: 4, ai: 'turret', portal: 'fair', pal: ['#e8a040', '#6a2a1a'], shoot: [{ k: 'ring', n: 12, dmg: 44, spd: 6, cd: 2.6 }, { k: 'aim', n: 3, spread: 20, dmg: 46, spd: 10, cd: 1.6 }] }),
  ringmaster: E('ringmaster', 'Gilded Ringmaster', { boss: 1, hp: 11000, def: 20, spd: 2.8, dmg: 60, r: 1.3, xp: 1800, lt: 5, ai: 'orbit', pal: ['#ffd060', '#6a1a2a'], shoot: [{ k: 'aim', n: 5, spread: 36, dmg: 52, spd: 11, cd: 1.1 }, { k: 'spiral', n: 3, dmg: 42, spd: 8, cd: 0.2 }, { k: 'summon', e: 'reveler', n: 3, cd: 7 }] }),
  jester: E('jester', 'The Moonlit Jester', { boss: 1, hp: 64820, def: 24, spd: 2.6, dmg: 80, r: 1.4, xp: 5200, lt: 6, ai: 'orbit', pal: ['#9ab0ff', '#2a2050'], shoot: [],
    phases: [
      { below: 1.0, shoot: [{ k: 'aim', n: 5, spread: 40, dmg: 58, spd: 12, cd: 1.1 }, { k: 'ring', n: 18, dmg: 50, spd: 6, cd: 2.4, wave: true }] },
      { below: 0.65, shoot: [{ k: 'spiral', n: 4, dmg: 52, spd: 8, cd: 0.2 }, { k: 'aim', n: 7, spread: 54, dmg: 62, spd: 13, cd: 1.0, ap: true }, { k: 'summon', e: 'reveler', n: 3, cd: 7 }] },
      { below: 0.3, shoot: [{ k: 'ring', n: 26, dmg: 60, spd: 7, cd: 1.9, wave: true, st: ['confused', 2] }, { k: 'spiral', n: 6, dmg: 55, spd: 9, cd: 0.16 }, { k: 'aim', n: 9, spread: 60, dmg: 66, spd: 14, cd: 0.9, ap: true }, { k: 'summon', e: 'lanternwisp', n: 4, cd: 5 }] },
    ] }),
  maw:     E('maw', 'Void Maw', { boss: 1, hp: 64030, def: 26, spd: 2.0, dmg: 90, r: 1.5, xp: 5000, lt: 6, ai: 'turret', pal: ['#18082a', '#d14cff'], shoot: [{ k: 'spiral', n: 5, dmg: 65, spd: 9, cd: 0.16 }, { k: 'ring', n: 26, dmg: 60, spd: 7, cd: 2.0 }, { k: 'summon', e: 'voidling', n: 4, cd: 7 }] }),
};

/** Realm zones (by distance from centre): shore, lowlands, midlands, highlands, godlands */
export const ZONES = [
  { name: 'Ashen Shore', enemies: ['slime', 'crab', 'gull', 'pirate'], boss: null },
  { name: 'Lowlands', enemies: ['goblin', 'wolf', 'imp', 'slime'], boss: null },
  { name: 'Midlands', enemies: ['ogre', 'wisp', 'spider', 'wolf'], boss: 'gorgon' },
  { name: 'Highlands', enemies: ['golem', 'wraith', 'drake', 'ogre'], boss: 'colossus' },
  { name: 'Godlands', enemies: ['dknight', 'horror', 'seraph', 'drake'], boss: 'warlord' },
];

export const DUNGEONS = {
  crypt:    { name: 'Hollow Crypt', color: '#8cc8b0', floor: '#2b3340', wall: '#161b24', rooms: 10, mobs: ['bone', 'bat', 'wraith'], boss: 'lich', minLt: 2, hint: 'Undead halls beneath the midlands.' },
  hive:     { name: 'Sunken Hive', color: '#e8c234', floor: '#5a4a1a', wall: '#2a2208', rooms: 11, mobs: ['larva', 'wasp', 'spider'], boss: 'brood', minLt: 3, hint: 'A swarming amber maze.' },
  sanctum:  { name: 'Drowned Sanctum', color: '#68e0e8', floor: '#1f4a5a', wall: '#0b2030', rooms: 12, mobs: ['priest', 'wraith', 'drake'], boss: 'tideseraph', minLt: 4, hint: 'A flooded temple of fallen seraphs.' },
  forge:    { name: 'Cinder Forge', color: '#ff7a2a', floor: '#4a2a22', wall: '#1c0f0c', rooms: 12, mobs: ['imp', 'golem', 'drake'], boss: 'forgemaster', minLt: 4, hint: 'A molten foundry run by a tyrant.' },
  mire:     { name: 'Rotting Mire', color: '#7bc96a', floor: '#2a4030', wall: '#101c14', rooms: 11, mobs: ['slime', 'spider', 'ogre', 'wisp'], boss: 'bogtitan', minLt: 3, hint: 'A sickly swamp full of poison.' },
  gaol:     { name: 'Wailing Gaol', color: '#cfe0ff', floor: '#2a2f3f', wall: '#0f1118', rooms: 16, rmin: 5, rmax: 9, mobs: ['wailer', 'shackle', 'jailer'], boss: 'hollowwarden', minLt: 5, trap: 'spikes', hint: 'A haunted prison of cells, spikes and restless ghosts.' },
  gloam:    { name: 'Gloamwood Hollow', color: '#b8f06a', floor: '#2d5a3a', wall: '#0e2416', rooms: 12, rmin: 7, rmax: 13, mobs: ['sparkling', 'bloomling', 'thistle'], boss: 'gloamqueen', minLt: 5, trap: 'bog', hint: 'A glowing fey wood crawling with sprites and sticky bogs.' },
  citadel:  { name: 'Ironbound Citadel', color: '#b0b0d0', floor: '#3a3a48', wall: '#14141c', rooms: 13, rmin: 6, rmax: 12, mobs: ['sentry', 'halberdier', 'bannerman'], boss: 'marshal', minLt: 5, trap: 'spikes', hint: 'A fortified keep of turrets and spears.' },
  frost:    { name: 'Frostbitten Vault', color: '#a0e0ff', floor: '#2a4a5e', wall: '#0c1c2a', rooms: 12, rmin: 6, rmax: 12, mobs: ['frostling', 'iceguard', 'rimecaster'], boss: 'rimewyrm', minLt: 5, trap: 'frost', hint: 'Ice caverns where everything is slowed.' },
  keep:     { name: "The Sovereign's Keep", color: '#ff7a5a', floor: '#2a1a22', wall: '#0d070a', rooms: 9, rmin: 8, rmax: 14, mobs: ['dknight', 'seraph', 'horror', 'voidling'], boss: 'sovereign', minLt: 6, trap: 'spikes', finale: true, hint: 'The final fortress. Reached only when the realm score fills.' },
  fair:     { name: 'Lanternlight Fair', color: '#ffcf7a', floor: '#2a3050', wall: '#3a2a3a', rooms: 12, rmin: 7, rmax: 13, mobs: ['reveler', 'fireworker', 'lanternwisp', 'puppet'], boss: 'jester', minLt: 5, festival: true, hint: 'A moonlit night festival of lanterns, masks and stray fireworks.' },
  pirate:   { name: 'Pirate Cave', color: '#e8b04a', floor: '#7a5a3a', wall: '#5a3a22', rooms: 20, mobs: ['piratebrute', 'piratecannoneer', 'parrot', 'monkey'], boss: 'dreadstump', mini: 'giantcrab', minLt: 1, cave: true, layout: 'cave', hint: "A flooded smugglers' cave reached from the Landing." },
  maze:     { name: 'Forest Maze', color: '#7ad04a', floor: '#3e7a32', wall: '#0c160a', rooms: 18, mobs: ['forestgoblin', 'armorsquirrel', 'minibutterfly'], heavy: { id: 'bigsquirrel', n: 2 }, boss: 'megamoth', minLt: 2, cave: true, layout: 'maze', hint: 'A tangled green maze where goblins and squirrels guard the moths.' },
  abyss:    { name: 'Abyss of Echoes', color: '#d14cff', floor: '#2a1a3a', wall: '#0e0716', rooms: 13, mobs: ['voidling', 'horror', 'dknight'], boss: 'maw', minLt: 5, hint: 'The deepest, deadliest hole in the realm.' },
};
export const BOSS_PORTAL = { megamoth: null, dreadstump: null, gorgon: 'crypt', colossus: 'hive', warlord: 'abyss', lich: null, brood: null, tideseraph: null, maw: null, forgemaster: null, bogtitan: null, hollowwarden: null, gloamqueen: null, obelisk: null, marshal: null, rimewyrm: null, sovereign: null, ringmaster: 'fair' };

/** Pets */
export const PET_SPECIES = [
  { name: 'Emberkit', c: ['#ff8c42', '#a5481a'] }, { name: 'Mossling', c: ['#7bc96a', '#3e7a33'] }, { name: 'Gloomcap', c: ['#b47cff', '#5b2a66'] },
  { name: 'Frostfin', c: ['#9fe0ff', '#3b7fa6'] }, { name: 'Duskmoth', c: ['#d9c2f0', '#5a4a7a'] }, { name: 'Cogbeetle', c: ['#d0b060', '#6b5a2a'] },
];
/**
 * Pet abilities. Each grows with the pet's level (1-30): stronger effects and shorter waits. at(L) returns the numbers
 * the engine uses; info(L) is the short line shown in the Pet Yard. f runs from 0 at level 1 to 1 at level 30.
 */
const pf = (L) => (Math.min(30, Math.max(1, L)) - 1) / 29, lerp = (a, b, t) => a + (b - a) * t, r1 = (v) => Math.round(v * 10) / 10;
export const PET_ABILITIES = {
  heal: { name: 'Heal', desc: 'Heals you periodically', at: (L) => ({ amt: Math.round(15 + 2.5 * L), cd: r1(lerp(8, 4, pf(L))) }), info: (v) => `${v.amt} HP every ${v.cd}s` },
  magicheal: { name: 'Magic Heal', desc: 'Restores your Magic Points periodically', at: (L) => ({ amt: Math.round(8 + 1.6 * L), cd: r1(lerp(8, 4, pf(L))) }), info: (v) => `${v.amt} MP every ${v.cd}s` },
  attackclose: { name: 'Attack Close', desc: 'Shoots at any close-range enemies and deals heavy damage', at: (L) => ({ range: 3.5, dmg: Math.round(60 + 7 * L), cd: r1(lerp(1.6, 0.8, pf(L))) }), info: (v) => `${v.dmg} damage every ${v.cd}s, within ${v.range} tiles` },
  attackmid: { name: 'Attack Mid', desc: 'Shoots at any mid-range enemies and deals medium damage', at: (L) => ({ range: 6.5, dmg: Math.round(30 + 3.5 * L), cd: r1(lerp(1.2, 0.6, pf(L))) }), info: (v) => `${v.dmg} damage every ${v.cd}s, within ${v.range} tiles` },
  attackfar: { name: 'Attack Far', desc: 'Shoots at any nearby far-range enemies and deals light damage', at: (L) => ({ range: 10, dmg: Math.round(14 + 1.6 * L), cd: r1(lerp(0.9, 0.45, pf(L))) }), info: (v) => `${v.dmg} damage every ${v.cd}s, within ${v.range} tiles` },
  electric: { name: 'Electric', desc: 'Zaps any enemy foolish enough to touch your pet. This attack has a chance of paralyzing your foes', at: (L) => ({ dmg: Math.round(20 + 4 * L), cd: r1(lerp(1.2, 0.6, pf(L))), chance: Math.round(lerp(10, 25, pf(L))) }), info: (v) => `${v.dmg} damage every ${v.cd}s per foe, ${v.chance}% paralyze` },
  savage: { name: 'Savage', desc: 'Your pet will run towards nearby enemies', at: (L) => ({ range: r1(lerp(5, 9, pf(L))), spd: r1(lerp(7, 10, pf(L))), dmg: Math.round(8 + 2 * L) }), info: (v) => `Hunts foes within ${v.range} tiles, bites for ${v.dmg}` },
  fury: { name: 'Rising Fury', desc: 'Standing still will charge this attack. Begin moving to release a blast of fury that hurts nearby enemies', at: (L) => ({ charge: r1(lerp(4, 2.5, pf(L))), dmg: Math.round(50 + 10 * L), r: r1(lerp(2.5, 4.5, pf(L))) }), info: (v) => `Up to ${v.dmg} damage in ${v.r} tiles, full charge in ${v.charge}s` },
  decoy: { name: 'Decoy', desc: 'Distracts enemies for a short while', at: (L) => ({ dur: r1(lerp(2, 5, pf(L))), cd: Math.round(lerp(20, 12, pf(L))) }), info: (v) => `Lures foes for ${v.dur}s every ${v.cd}s` },
};
/** Old saves used four abilities; map them onto the new set. */
export const PET_AB_RENAME = { mana: 'magicheal', attack: 'attackmid', shock: 'electric' };

/** Unique items: each carries one special effect (see engine.hitFx / hitPlayer / killEnemy). */
export const UNIQUES = {
  emberheart:  { base: 'w:bow:5',    name: 'Emberheart Bow',   fx: 'burn',    color: '#ff7a3a', desc: 'Arrows set enemies ablaze.' },
  stormcall:   { base: 'w:staff:5',  name: 'Stormcaller',      fx: 'chain',   color: '#9fd8ff', desc: 'Hits arc lightning to 2 nearby foes.' },
  leechfang:   { base: 'w:dagger:5', name: 'Leechfang',        fx: 'leech',   color: '#c0455a', desc: 'Hits restore a little health.' },
  glacier:     { base: 'w:katana:5',  name: 'Glacier Lance',    fx: 'chill',   color: '#b8ecff', desc: 'Hits slow enemies.' },
  doomcleaver: { base: 'w:sword:5',    name: 'Doomcleaver',      fx: 'splash',  color: '#ff5a3a', desc: 'Hits explode for splash damage.' },
  oathblade:   { base: 'w:sword:5',  name: 'Oathblade',        fx: 'execute', color: '#ffe9a8', desc: 'Double damage to foes under 25% health.' },
  mercywand:   { base: 'w:wand:5',   name: "Seraph's Mercy",   fx: 'mend',    color: '#ffffff', desc: 'Hits sometimes heal you.' },
  soulwell:    { base: 'w:staff:5',  name: 'Soulwell Staff',     fx: 'leech',   color: '#d98cff', desc: 'Hits restore a little health.' },
  ghostveil:   { base: 'a:cloak:5',  name: 'Ghostveil',        fx: 'ghost',   desc: 'Move much faster while invisible.' },
  titansigil:  { base: 'a:helm:5',   name: 'Titan Sigil',      fx: 'titan',   desc: 'Berserk also grants armor.' },
  thornmail:   { base: 'r:heavy:5',  name: 'Thornmail',        fx: 'thorns',  desc: 'Damages enemies that hit you.' },
  phoenixrobe: { base: 'r:robe:5',   name: 'Phoenix Robe',     fx: 'phoenix', desc: 'Once per life, cheat death.' },
  shadowhide:  { base: 'r:leather:5',name: 'Shadowhide',       fx: 'dodge',   desc: '10% chance to dodge any hit.' },
  surgering:   { base: 'g:atk:4',    name: 'Ring of Surge',    fx: 'surge',   desc: 'Kills restore health and mana.' },
  reaverband:  { base: 'g:dex:5',    name: 'Reaver Band',      fx: 'glass',   bonus: { atk: 6, dex: 12, def: -4 }, desc: 'A glass cannon: more power, less armor.' },
  /* user-designed uniques */
  commandcornea: { base: 'a:orb:5', name: 'Command Cornea', color: '#9ad86a', mp: 200, cd: 1, ubonus: { def: 5, wis: 10 }, src: 'gloam', source: 'Realm of the Mad God', desc: '' },
  vigor: { base: 'w:staff:6', name: 'Vigor', color: '#ff9a5a', src: 'fair', source: 'Realm of the Mad God', desc: '', wstats: { dmg: [80, 100], shots: 1, spread: 0, spd: 21, range: 7, pierce: 1, rate: 1.05, shape: 'orb' } },
  blasphemousseal: { base: 'a:seal:5', name: 'Seal of Blasphemous Prayer', color: '#e8e0ff', mp: 120, cd: 5, ubonus: { spd: 4 }, src: 'abyss', source: 'Realm of the Mad God', desc: '' },
  eyering: { base: 'g:hp:5', name: 'E.Y.E.', color: '#c87aff', bonus: { hp: 75, mp: 75, vit: 6, def: 6 }, src: 'sanctum', source: 'Realm of the Mad God', desc: '' },
  cursedfinger: { base: 'a:scepter:5', name: "Sukuna's Finger", color: '#ff3a3a', mp: 150, cd: 14, src: 'crypt', source: 'Jujutsu Kaisen', desc: '' },
  /* Secure Contain Protect: each anomaly drops its own (scp: which one) */
  scpbar: { base: 'g:dex:5', name: '[DATA EXPUNGED]', color: '#e8e8e8', bonus: { dex: 6, att: 4, spd: 4 }, src: 'scp', scp: 'scp000', source: 'SCP Foundation', desc: '' },
  gateflame: { base: 'w:sword:6', name: "Gatekeeper's Flame", color: '#ff8a2a', src: 'scp', scp: 'scp001', source: 'SCP Foundation', desc: '' },
  livingrobe: { base: 'r:robe:6', name: 'Living Upholstery', color: '#d87a7a', src: 'scp', scp: 'scp002', source: 'SCP Foundation', desc: '' },
  wetware: { base: 'g:dex:5', name: 'Wetware Coprocessor', color: '#6aff9a', bonus: { dex: 5, wis: 4, mp: 40 }, src: 'scp', scp: 'scp003', source: 'SCP Foundation', desc: '' },
  rustkey: { base: 'w:dagger:6', name: 'The Thirteenth Key', color: '#c88a4a', src: 'scp', scp: 'scp004', source: 'SCP Foundation', desc: '' },
  skeletonkey: { base: 'a:prism:5', name: 'Skeleton Key', color: '#e8d8a0', mp: 70, cd: 1.5, src: 'scp', scp: 'scp005', source: 'SCP Foundation', desc: '' },
  springgarb: { base: 'r:leather:6', name: 'Spring-Soaked Garb', color: '#7ad0ff', src: 'scp', scp: 'scp006', source: 'SCP Foundation', desc: '' },
  pocketworld: { base: 'a:orb:5', name: 'Pocket World', color: '#3a7ae8', mp: 90, cd: 3, src: 'scp', scp: 'scp007', source: 'SCP Foundation', desc: '' },
  patientzero: { base: 'a:poison:5', name: 'Patient Zero Canister', color: '#8ad84a', src: 'scp', scp: 'scp008', source: 'SCP Foundation', desc: '' },
  redicebow: { base: 'w:bow:6', name: 'Red Ice Bow', color: '#ff3a4a', src: 'scp', scp: 'scp009', source: 'SCP Foundation', desc: '' },
  collarremote: { base: 'a:mace:5', name: 'Collar Remote', color: '#c8a0ff', mp: 90, cd: 4, src: 'scp', scp: 'scp010', source: 'SCP Foundation', desc: '' },
  gospel: { base: 'a:tome:5', name: 'The Gospel', color: '#d040ff', icon: 'gospel', src: 'abyss', source: 'Re: Zero', desc: '' },
  keenapin: { base: 'g:def:5', name: "Keena's Hairpin", color: '#eef0f8', icon: 'dovepin', bonus: { hp: 60, def: 6, spd: 4 }, src: 'maze', source: 'Demon King Daimao', desc: '' },
  twilightgem: { base: 'g:mp:5', name: 'Twilight Gemstone', color: '#b89aff', bonus: { mp: 110, def: 8, spd: 5, wis: 5 }, src: 'gloam', source: 'Realm of the Mad God', desc: '' },
};
Object.assign(UNIQUES, {
  dirgeblade:   { base: 'w:sword:6', name: 'Dirgeblade', fx: 'crit', color: '#b8c8ff', desc: 'Hits crit for double damage 12% of the time.', src: 'gaol' },
  chainbreaker: { base: 'w:sword:6', name: 'Chainbreaker', fx: 'splash', color: '#9aa0b8', desc: 'Hits explode for splash damage.', src: 'gaol' },
  wardeneye:    { base: 'g:wis:5', name: "Warden's Eye", fx: 'novakill', bonus: { wis: 8, dex: 6 }, desc: 'Kills release a ring of bolts.', src: 'gaol' },
  sorrowshroud: { base: 'r:heavy:6', name: 'Shroud of Sorrow', fx: 'bulwark', desc: 'Defense rises 50% below 40% health.', src: 'gaol' },
  lanternskull: { base: 'a:skull:5', name: 'Lantern Skull', fx: 'echo', desc: 'Abilities also stun nearby foes.', src: 'gaol' },
  gloamstaff:   { base: 'w:staff:6', name: 'Gloamstaff', fx: 'pierceall', color: '#c8ff7a', desc: 'Bolts pass through every enemy.', src: 'gloam' },
  thistlebow:   { base: 'w:bow:6', name: 'Thistle Bow', fx: 'manahit', color: '#a0e070', desc: 'Hits restore a little mana.', src: 'gloam' },
  petalweave:   { base: 'r:robe:6', name: 'Petalweave', fx: 'regen', desc: 'Slowly regenerates health.', src: 'gloam' },
  feyband:      { base: 'g:spd:5', name: 'Fey Band', fx: 'haste', bonus: { spd: 10 }, desc: 'Move 15% faster.', src: 'gloam' },
  dewdroptome:  { base: 'a:tome:5', name: 'Dewdrop Tome', fx: 'echo', desc: 'Abilities also stun nearby foes.', src: 'gloam' },
  sunspire:     { base: 'w:katana:6', name: 'Sunspire', fx: 'pierceall', color: '#ffe9a8', desc: 'Piercing blade shots hit everything.', src: 'realm' },
  obeliskseal:  { base: 'g:vit:5', name: 'Obelisk Seal', fx: 'regen', bonus: { vit: 10, hp: 40 }, desc: 'Slowly regenerates health.', src: 'realm' },
  vigilcrown:   { base: 'a:helm:5', name: 'Vigil Crown', fx: 'echo', desc: 'Abilities also stun nearby foes.', src: 'realm' },
});
Object.assign(UNIQUES, {
  marshalblade: { base: 'w:sword:6', name: "Marshal's Blade", fx: 'execute', color: '#e0e0f8', desc: 'Double damage to foes under 25% health.', src: 'citadel' },
  siegebow:     { base: 'w:bow:6', name: 'Siege Bow', fx: 'splash', color: '#c8a878', desc: 'Hits explode for splash damage.', src: 'citadel' },
  bulwarkaegis: { base: 'a:shield:5', name: 'Bulwark Aegis', fx: 'echo', desc: 'Abilities also stun nearby foes.', src: 'citadel' },
  ironbastion:  { base: 'r:heavy:6', name: 'Ironbastion', fx: 'thorns', desc: 'Damages enemies that hit you.', src: 'citadel' },
  rallyband:    { base: 'g:def:5', name: 'Rally Band', fx: 'bulwark', bonus: { def: 10, hp: 30 }, desc: 'Defense rises 50% below 40% health.', src: 'citadel' },
  rimespear:    { base: 'w:katana:6', name: 'Rimespear', fx: 'chill', color: '#bfe8ff', desc: 'Hits slow enemies.', src: 'frost' },
  icicleorb:    { base: 'w:staff:6', name: 'Icicle Staff', fx: 'chain', color: '#d0f4ff', desc: 'Hits arc lightning to 2 nearby foes.', src: 'frost' },
  frostcloak:   { base: 'a:cloak:5', name: 'Frostcloak', fx: 'ghost', desc: 'Move much faster while invisible.', src: 'frost' },
  wyrmscale:    { base: 'r:leather:6', name: 'Wyrmscale', fx: 'dodge', desc: '10% chance to dodge any hit.', src: 'frost' },
  glaciersigil: { base: 'g:mp:5', name: 'Glacier Sigil', fx: 'manahit', bonus: { mp: 60, wis: 6 }, desc: 'Hits restore a little mana.', src: 'frost' },
});
Object.assign(UNIQUES, {
  kingsfall:    { base: 'w:bow:6', name: 'Kingsfall', fx: 'pierceall', color: '#ffb08a', desc: 'Arrows pass through every enemy.', src: 'keep' },
  ashscepter:   { base: 'w:staff:6', name: 'Scepter of Ash', fx: 'chain', color: '#ff9a6a', desc: 'Hits arc lightning to 2 nearby foes.', src: 'keep' },
  lastmantle:   { base: 'r:robe:6', name: 'Mantle of the Last Realm', fx: 'phoenix', desc: 'Once per life, cheat death.', src: 'keep' },
  crownshard:   { base: 'g:atk:5', name: 'Crown Shard', fx: 'crit', bonus: { atk: 10, dex: 8 }, desc: 'Hits crit for double damage 12% of the time.', src: 'keep' },
  ashedict:     { base: 'a:helm:5', name: 'Edict of Ash', fx: 'echo', desc: 'Abilities also stun nearby foes.', src: 'keep' },
});
Object.assign(UNIQUES, {
  moonbeambow:   { base: 'w:bow:6', name: 'Moonbeam Bow', fx: 'firework', color: '#ffe8a8', desc: 'Arrows sometimes burst like fireworks.', src: 'fair' },
  festivalfan:   { base: 'w:wand:6', name: 'Festival Fan', fx: 'chain', color: '#ffb0c8', desc: 'Hits arc lightning to 2 nearby foes.', src: 'fair' },
  revelmask:     { base: 'r:leather:6', name: 'Mask of Revels', fx: 'haste', desc: 'Move 15% faster.', src: 'fair' },
  bramblebow:    { base: 'w:bow:4', name: 'Bramble Bow', fx: 'thorns', color: '#7ad04a', wstats: { dmg: [26, 38], shots: 3, spread: 10, spd: 16, range: 7.04, pierce: 99, wave: true, rate: 1.35 }, desc: 'Engulfs enemies in a torrent of rapid armor-piercing thorns.', src: 'maze' },
  cocoonquiver:  { base: 'a:quiver:2', name: 'Cocoon Quiver', fx: 'cocoon', color: '#e8e0c8', mp: 60, desc: 'Fires two silk-wrapped arrows that paralyze.', src: 'maze' },
  // Hall of Answered Prayers: one for each slot
  gohei:         { base: 'w:wand:6', name: 'Purifying Gohei', fx: 'gohei', color: '#fff4d8', desc: '', src: 'prayer' },
  sanctuarybell: { base: 'a:spell:5', name: 'Sanctuary Bell', fx: 'sanctuary', color: '#ffd84a', desc: '', src: 'prayer' },
  narrowvestment: { base: 'r:leather:6', name: 'Vestment of Narrow Escapes', fx: 'graze', color: '#ff9a9a', ubonus: { spd: 6, dex: 4 }, desc: '', src: 'prayer' },
  answeredtalisman: { base: 'g:hp:5', name: 'Talisman of Answered Prayers', fx: 'answered', color: '#ff6a6a', ubonus: { def: 4 }, desc: '', src: 'prayer' },
  // Hall of the Waning Moon: one for each slot
  crescentglaive: { base: 'w:katana:6', name: 'Crescent Glaive', fx: 'crescent', color: '#d8c8ff', desc: '', src: 'waning' },
  orreryaegis:   { base: 'a:shield:5', name: 'Orrery Aegis', fx: 'orrery', color: '#d8b060', desc: '', src: 'waning' },
  eclipserobe:   { base: 'r:robe:6', name: 'Eclipse Robe', fx: 'penumbra', color: '#3a2a5a', ubonus: { wis: 5, mp: 40 }, desc: '', src: 'waning' },
  leviathansignet: { base: 'g:atk:5', name: 'Leviathan Signet', fx: 'airraid', color: '#c8a878', desc: '', src: 'waning' },
  // Hall of Eternal Blossoms: one for each slot
  claymawfang: { base: 'w:dagger:6', name: 'Claymaw Fang', fx: 'clayburst', color: '#d8b080', desc: '', src: 'putty' },
  caverlamp: { base: 'g:wis:5', name: "Caver's Headlamp", fx: 'lamp', color: '#ffd8a0', desc: '', src: 'putty' },
  returnscythe: { base: 'w:sword:6', name: "Gatekeeper's Returning Scythe", fx: 'scythe', color: '#e8e0f0', desc: '', src: 'bloomhall' },
  twinorbsutra: { base: 'a:tome:5', name: 'Sutra of the Two Orbs', fx: 'yinyang', color: '#b8a0ff', desc: '', src: 'bloomhall' },
  parasolgown: { base: 'r:robe:6', name: 'Gown of the Open Parasol', fx: 'parasol', color: '#ff8ab8', ubonus: { def: 4 }, desc: '', src: 'bloomhall' },
  satellitering: { base: 'g:wis:5', name: 'Ring of Four Satellites', fx: 'satellites', color: '#ffd84a', desc: '', src: 'bloomhall' },
  // Hall of Twin Dreams: one for each slot
  chaindreamwand: { base: 'w:wand:6', name: 'Wand of Chained Dreams', fx: 'chaindream', color: '#ff9ad8', desc: '', src: 'duel' },
  twinmirrortome: { base: 'a:spell:5', name: 'Twin Mirror Tome', fx: 'reflect', color: '#9ac8ff', desc: '', src: 'duel' },
  fiveheartrobe: { base: 'r:robe:6', name: 'Robe of Five Hearts', fx: 'hearts', color: '#ff5a7a', ubonus: { hp: 30 }, desc: '', src: 'duel' },
  summonersignet: { base: 'g:dex:5', name: 'Signet of the Summoned', fx: 'summon', color: '#ffd84a', desc: '', src: 'duel' },
  corsairring:   { base: 'g:hp:1', name: 'Corsair Ring', fx: 'treasure', color: '#ffd34d', bonus: { hp: 20, def: 2 }, ubonus: { hp: 80 }, desc: "+80 HP, and a pirate king's fury when you are nearly dead.", src: 'pirate' },
  lanterncharm:  { base: 'g:vit:5', name: 'Paper Lantern Charm', fx: 'regen', bonus: { vit: 8, wis: 8 }, desc: 'Slowly regenerates health.', src: 'fair' },
  confetticloak: { base: 'a:cloak:5', name: 'Confetti Cloak', fx: 'ghost', desc: 'Move much faster while invisible.', src: 'fair' },
});
Object.assign(UNIQUES, {
  hexeye: { base: 'a:skull:5', name: "Hexmother's Eye", color: '#7be08a', mp: 120, cd: 2.5, src: 'gloam', desc: '' },
});
// Unique effect text. {p:36}-style tokens are filled with the value and its per-point stat growth ({pa:} damage also
// scales with ATT); tooltips show the value for your current stats (see scaleDesc in uniques.js).
/** The Hadal Trench's uniques: one for every slot (dropped by the Lanternmaw). */
Object.assign(UNIQUES, {
  abyssalharpoon: { base: 'w:bow:6', name: 'Abyssal Harpoon', color: '#5ad8c8', desc: '', src: 'trench', wstats: { dmg: [190, 250], shots: 1, spread: 0, range: 8.5, spd: 17, pierce: 1, rate: 0.55, shape: 'arrow' } },
  hadalpearl:     { base: 'a:orb:5', name: 'Pearl of the Hadal Deep', color: '#e8f4ff', desc: '', src: 'trench' },
  divingsuit:     { base: 'r:leather:6', name: 'Abyssal Diving Suit', color: '#ffb04a', desc: '', src: 'trench' },
  anglerring:     { base: 'g:wis:5', name: 'Anglerlight Ring', color: '#9affd8', desc: '', src: 'trench' },
});
/** Treasure-room uniques: dropped only by the Gilded Mimic (treasure.js). */
Object.assign(UNIQUES, {
  mimicfang:  { base: 'w:dagger:6', name: "Mimic's Fang", color: '#ffd34d', desc: '', src: 'treasure' },
  hoardplate: { base: 'r:heavy:6', name: "Hoardkeeper's Plate", color: '#e8b030', desc: '', src: 'treasure' },
  luckycoin:  { base: 'g:dex:5', name: 'Lucky Coin', color: '#fff0a0', desc: '', src: 'treasure' },
});
/** Uniques for the classes added with the katana and the twelve new ability families. */
Object.assign(UNIQUES, {
  thousandcuts:  { base: 'w:katana:6', name: 'Thousand Cuts', color: '#ffd0e0', desc: '', src: 'citadel' },
  galesplitter:  { base: 'w:katana:6', name: 'Gale Splitter', color: '#bff0ff', desc: '', src: 'frost' },
  unbrokenhelm:  { base: 'a:helm:5', name: 'Helm of the Unbroken', color: '#ff8a5a', desc: '', src: 'abyss' },
  dawnseal:      { base: 'a:seal:5', name: 'Seal of the Dawn', color: '#ffe28a', desc: '', src: 'sanctum' },
  widowvial:     { base: 'a:poison:5', name: "Widow's Vial", color: '#7ad04a', desc: '', src: 'mire' },
  bramblesnare:  { base: 'a:trap:5', name: 'Bramble Snare', color: '#9ad86a', desc: '', src: 'hive' },
  stillpoint:    { base: 'a:orb:5', name: 'Orb of the Still Point', color: '#c8e0ff', desc: '', src: 'gloam' },
  kaleidoprism:  { base: 'a:prism:5', name: 'Kaleidoscope Prism', color: '#ff9ae8', desc: '', src: 'fair' },
  stormlord:     { base: 'a:scepter:5', name: "Stormlord's Scepter", color: '#d8a0ff', desc: '', src: 'gaol' },
  vortexstar:    { base: 'a:star:5', name: 'Vortex Star', color: '#e8e8f8', desc: '', src: 'sanctum' },
  lastlight:     { base: 'a:wakizashi:5', name: 'Last-Light Wakizashi', color: '#ffb080', desc: '', src: 'citadel' },
  starlute:      { base: 'a:lute:5', name: 'Lute of Falling Stars', color: '#ffe08a', desc: '', src: 'fair' },
  pactmace:      { base: 'a:mace:5', name: 'Mace of the Host', color: '#9af0e0', desc: '', src: 'crypt' },
  voidsheath:    { base: 'a:sheath:5', name: 'Sheath of the Severed Sky', color: '#b8a0ff', desc: '', src: 'abyss' },
  novaheart:     { base: 'a:core:5', name: 'Heart of the Nova', color: '#ffb040', desc: '', src: 'forge' },
  heartwood:     { base: 'a:sigil:5', name: 'Heartwood Sigil', color: '#e8a0c8', desc: '', src: 'gloam' },
});
const DESC = {
  scpbar: 'Expunge: Every 10th hit bars a foe for {d:2.5}: it is Cursed and Stunned (bosses are only Cursed) and takes {pa:120}.',
  gateflame: 'Gate\'s Flame: Hits set foes ablaze for {pa:40}/s for 3s. Every 4th swing also sweeps an arc of 7 flames for {pa:90} each.',
  livingrobe: 'Redecorate: Foes you kill become flesh furniture for {d:4} that spits at foes near it for {pa:60}. Up to {k:3} at once.',
  wetware: 'Overclock: Hits raise your rate of fire 1% each, up to {p:30}%. At the cap it overheats: a burst for {pa:250} within 3 tiles, then it resets.',
  rustkey: 'Twelve Locks: Each hit turns one of a foe\'s 12 locks. The 12th opens it: a burst for {pa:600} within {r:2} tiles.',
  skeletonkey: 'Any Door: Blink up to {r:6} tiles to your cursor, even through walls. Foes within 3 tiles of where you land take {pa:200} and lose their armor for {d:3}.',
  springgarb: 'Fountain of Youth: Stand still for 1s to raise a spring for {d:4}. Inside it you heal {p:3}% HP a second and are cleansed.',
  pocketworld: 'Pocket World: Throws a tiny planet to your cursor for {d:5}. It pulls foes within {r:4} tiles, its moons hit for {pa:90} and its storms zap and Slow.',
  patientzero: 'Outbreak: Foes in the splash carry the plague. If they die infected they rise as a zombie ally for {d:6} that bites for {pa:70}.',
  redicebow: 'Inverted Thermals: Hits leave red ice that Slows foes in it and shatters after 2s for {pa:150} within {r:1.5} tiles. Up to {k:4} patches.',
  collarremote: 'Collar: Collars up to {k:2} foes near your cursor for {d:5}. They shoot their allies for {pa:80}, then the collar blows for {pa:300}.',
  gospel: [
    'Witch\'s Hands: Your tome also sends out {k:6} shadow hands. They reach up to {r:9} tiles toward your cursor and grab foes within {r:2.5} tiles of that spot.',
    'Each hand deals {pa:110} and holds its foe for {d:0.6}s (bosses are not held). Everything grows with WIS, and the damage with ATT too.',
  ].join('\n'),
  keenapin: 'Startled: Getting hit sets off an explosion for {pa:150} within {r:3} tiles and turns you invisible for {d:2.5}s. Once every 6s.',
  blasphemousseal: [
    'Blasphemous Prayer: Grants Healing and Damaging within 5 (+0.1 per WIS over 50) tiles for 5s (+0.1s per WIS over 50).',
    'You are Invulnerable for 2.2s.',
  ].join('\n'),
  eyering: 'Psychic Retaliation: When you are hit, fires a psychic bolt at the nearest foe for 300-400 damage. It flies at 17 tiles/s, slowing to 10 after 0.1s, and reaches 10.35 tiles.',
  cursedfinger: 'Malevolent Shrine: Opens a domain around you (radius {r:9} tiles) for 4s. Foes inside take 10 slashes a second for {pa:60}, ignoring DEF. Non-bosses under 12% HP turn to dust.',
  commandcornea: [
    'Hex: Hits add 1 Hex (stacks to 100). Each stack deals 5 (+0.05 per MP over 300) poison/s within 5 (+0.005 per MP over 300) tiles.',
    'Ability: Hits 1000 (+1.5 per MP over 300) plus 500 (+5 per MP over 300) poison over 3s within 5 (+0.005 per MP over 300) tiles.',
    'Curses foes within 6 (+0.1 per WIS over 50) tiles for 5.5s (+1s per 10 WIS over 50).',
    'Consumes 25 Hex per foe for a 500 / 650 / 800 / 950 (+1 per MP over 300) poison burst within 3 / 4 / 5 / 6 tiles.',
  ].join('\n'),
  vigor: [
    'Festival Spirit: 5% chance on shoot to release a spirit that deals 250 damage every 1.6s and explodes for 250 after 8s.',
    'Alternates volleys: 1 bolt with a tight wave (105% rate of fire), then 2 bolts with a wide wave (80% rate of fire). Bolts slow from 21 to 7 speed.',
  ].join('\n'),
  twilightgem: 'Twilight: Your ability costs 20% less MP.',
  abyssalharpoon: 'Reel In: Hits drag ordinary foes {r:1.5} tiles toward you. Every 3rd hit on the same foe sets off a pressure burst of {pa:240} around it.',
  hadalpearl: 'Crush Depth: {d:1.2} after the stasis the field implodes, dragging foes to its centre for {pa:320}, plus {pa:80} for each foe caught.',
  divingsuit: 'Pressure Seal: Immune to Pressure. Every {cd:14} a bubble shield blocks a hit, then bursts into {k:10} bubbles of {pa:60}.',
  anglerring: 'Lure Light: A lure lights the dark (wider in the trench) and zaps the nearest foe every 1.2s for {pa:80}, Cursing it for {d:2}.',
  mimicfang: 'Gilded Bite: Hits have a {c:8} chance to shake loose {p:6} gold, and every 10th hit bites for {pa:250}.',
  hoardplate: 'Hoard: +1 DEF for every 2,000 gold you carry, up to {k:8} DEF.',
  luckycoin: 'Coin Flip: {c:10} chance that a hit taken is ignored as the coin flips, striking the nearest foe for {pa:200}.',
  thousandcuts: 'Thousand Cuts: Every hit leaves a cut on the foe. At 8 cuts it is sliced apart for {pa:400} damage and the cuts close.',
  galesplitter: 'Afterimage: A moment after each volley, an echo of it is loosed from where you stood, dealing {pp:50} of its damage.',
  unbrokenhelm: 'Unbroken: While Berserk you shrug off Slowed and Stunned, and every kill adds 0.5s of Berserk and heals {p:15} HP.',
  dawnseal: 'Dawnbreak: Raising the seal calls pillars of light onto the {k:3} foes nearest your cursor, {pa:250} damage each.',
  widowvial: 'Plague: A poisoned foe that dies bursts, poisoning every foe within {r:3} for {pa:200} over 3s. The plague spreads on from them too.',
  bramblesnare: 'Bramble Burst: The trap bursts into {k:12} piercing thorns of {pa:80}, and roots ordinary foes in the blast for {d:1.5}.',
  stillpoint: 'Still Point: Stasis also stops enemy bullets: every bullet within {r:3} of the field vanishes. (Not in the shrine halls.)',
  kaleidoprism: 'Kaleidoscope: When the decoy bursts it scatters {k:16} prismatic shards, each dealing {pa:90}.',
  stormlord: 'Forked Storm: A second bolt forks from the first foe struck, chaining {k:3} more times for {pa:100}. Every foe near the strike is Cursed for 3s.',
  vortexstar: 'Vortex: Also hurls a great star that flies out and returns to you, cutting foes for {pa:140} each way. Every cut restores 2 MP.',
  lastlight: 'Last Light: The flurry deals triple damage to foes under 30% health, and each of those cuts heals you for {p:8} HP.',
  starlute: 'Falling Stars: The song calls {k:6} stars down around your cursor over 1.5s, each hitting foes within 1.5 tiles for {pa:150}.',
  pactmace: 'The Host: Raises one more spirit, and each spirit bursts when it fades, hitting foes within 2.5 tiles for {pa:180}.',
  voidsheath: 'Severed Sky: The air you cut through splits 0.4s after the dash: every foe within 1.5 tiles of the path takes {pa:300}.',
  novaheart: 'Stoke the Core: Hold Space up to 1.5s to stoke the core, then let go: up to 2.5x damage in a blast twice as wide. A full stoke splits into {k:6} embers of {pa:140}.',
  heartwood: 'Heartwood: The grove grows {k:3} blossoms. Walking over one heals {p:60} HP and restores 20 MP.',
  emberheart: 'Cinder Seeds: Arrows set the target burning for 3s, dealing {pa:36} damage/s. A burning enemy that dies spreads the flames to foes within {r:3} tiles.',
  stormcall: 'Thunderhead: Every 5th volley strikes the foe nearest your cursor with lightning for {pa:180}, chaining to {k:3} foes within {r:4} tiles.',
  leechfang: 'Fang Frenzy: Hits heal you for {p:3}. 8 hits within 4s trigger Frenzy: +40% fire rate for {d:3}.',
  glacier: 'Permafrost: Hits slow. Every 5th hit freezes the target for {d:2} and shatters it for {pa:120} damage.',
  doomcleaver: 'Cleave Echo: Every 4th volley sends a shockwave that hits foes within {r:3} tiles for {pa:140}.',
  oathblade: 'Oath of Ruin: Each hit on the same target adds {pp:5} damage (max 12 stacks). Targets under 20% health take {pp:100} extra damage.',
  mercywand: 'Mercy: Hits have a {c:12} chance to heal you for {p:15} and a 5% chance to cleanse.',
  soulwell: 'Soul Siphon: Kills store souls (max 10), each +3% damage. At 10 they burst into {k:14} bolts of {pa:120} damage, reaching {r:6} tiles.',
  dirgeblade: 'Dirge: 12% of volleys deal {pp:200} damage. 12% of hits Mourn the target (+15% damage taken) for {d:4}.',
  chainbreaker: 'Chain Reaction: Hits explode for {pp:40} splash damage within {r:1.7} tiles. Blast kills explode again (up to 3 times).',
  gloamstaff: 'Gloam Piercing: Bolts pierce every enemy and gain {pp:10} damage per enemy hit.',
  thistlebow: 'Thistle Volley: Hits restore 1.5 MP. Every 6th volley adds {k:5} thistle arrows at {pp:80} damage.',
  sunspire: 'Sunbeam: Every 7th volley fires a {r:12}-tile beam that deals {pa:250} to every enemy in the line.',
  marshalblade: 'Battle Rhythm: Kills grant {pp:5} damage (max 10 stacks), lasting {d:10} after the last kill.',
  siegebow: 'Siege Shell: 25% of volleys lob a shell that explodes in {r:2.5} tiles for {pa:200}.',
  rimespear: 'Rime Lance: Hits stack Frostbite (max 5), each stack dealing {p:20} damage/s. At 5 stacks it bursts in {r:2.5} tiles for {pa:150} and slows.',
  icicleorb: 'Icicle Barrage: Every 3rd volley adds {k:3} icicles at {pp:70} damage that slow for {d:2.5}.',
  kingsfall: 'Royal Volley: Arrows pierce everything. {c:10} of volleys add a fan of {k:7} arrows at {pp:50} damage.',
  ashscepter: 'Ash Storm: 15% of hits leave a {r:2}-tile ash cloud for 3s that burns for {pa:55} damage/s.',
  moonbeambow: 'Moonbeam Rocket: Every 5th hit loads a rocket into your next volley that explodes in {r:3} tiles for {pa:220}.',
  festivalfan: 'Revelry: Hits throw confetti at {k:2} foes within {r:3} tiles for {pp:40} damage. Each hit adds +2% fire rate (max 10, 3s).',
  ghostveil: 'Veil Step: +50% speed while invisible. When it ends, foes within {r:3} tiles are stunned for {d:1.5}.',
  titansigil: "Titan's Wrath: Berserk also grants Armored. When it ends, a slam hits foes within {r:3} tiles for {pa:150}.",
  lanternskull: 'Lantern Light: Also plants a {r:3}-tile lantern at your cursor for 4s that heals {p:8} HP/s.',
  dewdroptome: 'Dewdrop: Also leaves a {r:3}-tile dew pool for 4s that heals {p:8} HP/s, restores {p:5} MP/s and cleanses.',
  vigilcrown: 'Vigil: Also cuts damage taken by 30% for {d:3}.',
  bulwarkaegis: 'Parry: Also destroys enemy shots within {r:4} tiles.',
  frostcloak: 'Hoarfrost: While invisible you leave a chilling trail. When it ends, foes within {r:3} tiles freeze for {d:1}.',
  ashedict: 'Edict of Ash: Also scorches {r:3.5} tiles around you for 4s, burning for {p:60} damage/s.',
  confetticloak: 'Confetti Burst: +40% speed while invisible. When it ends, {k:12} confetti bolts deal {pa:80} and foes within {r:4} tiles are stunned.',
  hexeye: [
    'Hex: Hits add a Hex stack (max 100, fades after 8s). Each stack deals 5 (+0.05 per MP over 300) poison/s, splashing 40% within 5 tiles.',
    'Ability: Curse blast at your cursor for 1000 (+1.5 per MP over 300) plus 500 (+5 per MP over 300) poison. Curses foes for 5.5s (+1s per 10 WIS over 50).',
    'Consumes 25 Hex per foe for a 500-950 poison burst (grows every 5 levels).',
  ].join('\n'),
  thornmail: 'Thorns: Reflects {pp:40} of damage taken (min 30) to foes within {r:3} tiles. Each hit adds +1 DEF (max 10, 5s).',
  phoenixrobe: 'Rebirth: Once per life, lethal damage revives you at 50% HP firing a ring of fire for {pa:150} and healing {p:30} HP/s for 6s.',
  shadowhide: 'Umbral Dodge: {c:12} chance to dodge a hit and turn invisible for 1.5s.',
  sorrowshroud: 'Shroud of Sorrow: +50% DEF below 40% HP. Below 25% HP, absorbs one hit every {cd:20}.',
  petalweave: 'Bloom: Regenerate {p:4} HP/s. After standing still for 2s, also {p:8} HP/s and {p:2} MP/s.',
  ironbastion: 'Fortify: Standing still for 1.5s grants {p:10} DEF.',
  wyrmscale: 'Wyrmscale Chill: {c:10} chance to dodge a hit and slow foes within {r:3} tiles.',
  lastmantle: 'Last Stand: Once per life, lethal damage leaves you at 40% HP, stuns nearby foes and cuts damage taken by 30% for {d:8}.',
  revelmask: 'Mask of Revels: +15% speed. {c:8} chance to dodge a hit and gain Speedy for 2s.',
  surgering: 'Kill Surge: Kills restore {p:8} HP and MP. 3 kills within 3s grant Speedy for 3s.',
  reaverband: 'Crimson Pact: {pp:20} damage, or {pp:50} under 30% HP, but each weapon hit costs 1 HP.',
  wardeneye: "Warden's Gaze: Kills release {k:8} bolts of {pa:60} damage and curse the nearest foe for {d:5}.",
  feyband: 'Fey Mist: Taking damage makes you 30% faster for {d:2}.',
  obeliskseal: 'Obelisk Aegis: Dropping below 50% HP stuns foes within {r:4} tiles and hits them for {pa:100} (every 30s).',
  rallyband: 'Rally: +50% DEF below 40% HP. Kills heal {pp:3} of max HP.',
  glaciersigil: 'Glacial Focus: Hits restore {p:1.5} MP. Your ability costs 20% less.',
  crownshard: 'Crown Shard: 12% of volleys crit for double damage. Each crit adds {pp:10} damage for 4s (max 5).',
  lanterncharm: 'Lantern Charm: Regenerate {p:2} HP and MP per second. Every 10s, a lantern pulse heals {p:20}.',
  bramblebow: 'Thorn Torrent: A torrent of armor-piercing thorns at 135% rate of fire, dealing {pp:100} damage.',
  cocoonquiver: 'Cocoon Shot: Fires 2 arrows (5 degree gap) that pierce, pass through cover and paralyze for 2s. Each deals 150-250 (+6.5 per SPD over 41) damage; range 7.7 tiles.',
  gohei: 'Purification: Every 5th volley also releases a ring of {k:8} talismans around you, each dealing {pa:120} damage.',
  sanctuarybell: 'Sanctuary: Casting your spell also makes you untouchable for {d:1.2}.',
  narrowvestment: 'Narrow Escape: Every enemy bullet you graze in a dungeon restores {p:6} HP.',
  answeredtalisman: 'Answered Prayer: Once every {cd:60}, a blow that would kill you is refused: you keep 1 HP and are untouchable for 2s.',
  crescentglaive: 'Crescent Wake: Every 4th volley also sends a crescent that pierces every foe for {pa:180} damage.',
  orreryaegis: 'Orbit: Raising your shield sets {k:4} planets circling you for {d:5}, each striking foes it touches for {pa:60}.',
  eclipserobe: 'Penumbra: A hit taken above half health makes you untouchable for {d:0.8}, at most once every 6s.',
  leviathansignet: 'Air Raid: Every 10th kill calls {k:6} bombs around your cursor, each hitting foes within 1.5 tiles for {pa:150}.',
  claymawfang: 'Clay Burst: Every 6th hit bursts into wet clay, hitting foes within {r:1.5} for {pa:90} and slowing them for 2s.',
  caverlamp: "Headlamp: Every 5s your lamp flashes, blinding foes within {r:3} (stunned for 0.8s) and dealing {pa:60}. In dark caves your light reaches further.",
  returnscythe: 'Returning Scythe: Every 6th volley throws a scythe that hunts the nearest foe, then swings back to you, cutting everything it touches for {pa:120}.',
  twinorbsutra: 'Two Orbs: Casting also releases 2 great orbs that bounce off walls for {d:5}, each striking foes it touches for {pa:70}.',
  parasolgown: 'Open Parasol: When you are hit, a parasol opens: for {d:3} you take 35% less damage, at most once every 10s.',
  satellitering: 'Four Satellites: Four satellites circle you, each firing at the nearest foe every 0.7s for {pa:40}.',
  chaindreamwand: 'Chain Reaction: Foes you kill explode, hitting foes within {r:1.6} for {pa:90}. Explosion kills explode too, up to 5 in a chain.',
  twinmirrortome: 'Reflection: Casting your spell turns every enemy bullet within {r:3} into your own shot, flying back for {pa:60} damage. (Not in the shrine halls.)',
  fiveheartrobe: 'Five Hearts: Every 8 kills fill a heart (up to 5). A hit taken with a full heart spends it instead, healing {p:40} HP and releasing {k:12} shots of {pa:70}.',
  summonersignet: 'Boss Attack: Every 25th kill summons a phantom boss beside you for {d:6}, firing a ring of {k:8} shots for {pa:70} every 0.8s.',
  corsairring: "The King's Treasure: +80 HP. Shooting while below 25% HP grants +8 ATT and +8 DEF for {d:8}.",
};
for (const [k, d] of Object.entries(DESC)) { UNIQUES[k].tpl = d; UNIQUES[k].desc = scaleDesc(k, d); }
for (const k of Object.keys(UNIQUES)) UNIQUES[k].fx = k;
const SRC = { leechfang: 'crypt', ghostveil: 'crypt', soulwell: 'crypt', mercywand: 'hive', surgering: 'hive', stormcall: 'sanctum', glacier: 'sanctum', emberheart: 'forge', doomcleaver: 'forge', titansigil: 'forge', thornmail: 'forge', shadowhide: 'mire', reaverband: 'mire', oathblade: 'abyss', phoenixrobe: 'abyss' };
for (const [k, v] of Object.entries(SRC)) UNIQUES[k].src = v;
/**
 * Moonlight Village uniques (the three dancers and Kitsune Umi), the fishing rods and the Fishing Award.
 * Their effects have their own formulas (stat thresholds are converted to this game's stat caps) and live in uniques.js.
 */
const MOON_U = {
  rainmaker:    { base: 'a:tome:5', name: 'Rain Maker', color: '#7ab8ff', mp: 0, cd: 0.4, ubonus: { mp: 100, dex: 6 }, src: 'village',
    desc: 'Rain: hold Space while shooting to call rain 4.5 tiles toward your cursor every 0.4s.\nThe rain deals 500-550 armor-piercing damage in 1.5 tiles and drains 68 MP/s.' },
  taikodrums:   { base: 'a:helm:5', name: 'Taiko Drums', color: '#ffcf5a', mp: 100, cd: 1, ubonus: { def: 6, dex: 6 }, src: 'village',
    desc: 'Tempo Change: Inspired for 6.5s (within 4.5 tiles). Hold Space for 0.75s to change tempo.\nCrescendo: Berserk for 5s. Blitz Rhythm: +40% shot speed and +20% range.\nAdagio: Healing 40 HP/s (+1.5 per WIS over 50) for 4s within 5.5 tiles. Tranquil Rhythm: -25% shot speed, +35% range.' },
  parasol:      { base: 'a:cloak:5', name: 'Elegant Parasol', color: '#ff9ad0', mp: 150, cd: 4, ubonus: { atk: 8, vit: 8 }, src: 'village',
    desc: 'Trail of Seasons: dash 1-7.5 tiles toward your cursor (4 dashes per cast, 4s cooldown), loosing 14 diverging petals.\nPetals: 200-300 damage, pierce, pass cover, ignore DEF, Paralyze 3s.\nBlossoming Power: each dash ends in a 7.5-tile burst for 600 (+22 per VIT over 32) and adds a VIT Boost stack (+10% VIT per stack, max 5, 10s each).' },
  wakibiki:     { base: 'r:heavy:6', name: "Sage's Wakibiki", color: '#7ab8ff', ubonus: { vit: 15, wis: 15 }, derive: [['hp', 'vit', 0.8]], src: 'village', spirit: 'blue',
    desc: 'Blue Spirit: +80% of VIT as HP. On ability use: summons a blue Friendly Spirit (6s, every 1.5s) that zaps foes within 3 tiles for 150/s and slows them.\nSynergy (different spirits near each other): level 2 also deals 100/s, level 3 200/s.' },
  happi:        { base: 'r:leather:6', name: 'Ethereal Happi', color: '#ffd34d', ubonus: { spd: 15 }, derive: [['dex', 'spd', 0.1]], src: 'village', spirit: 'yellow',
    desc: 'Focus: +10% of SPD as DEX, but -25 SPD while shooting. On ability use: summons a yellow Friendly Spirit (6s, every 1.5s) that zaps foes within 3 tiles for 150/s and curses them.\nSynergy: level 2 also deals 100/s, level 3 200/s.' },
  kimono:       { base: 'r:robe:6', name: 'Flowering Kimono', color: '#ff9ad0', ubonus: { mp: 120, spd: 7, wis: 12 }, derive: [['atk', 'wis', 0.06]], src: 'village', spirit: 'pink',
    desc: 'Pink Spirit: +6% of WIS as ATT. On ability use: summons a pink Friendly Spirit (6s, every 1.5s) that zaps foes within 3 tiles for 150/s and grants Healing within 3 tiles.\nSynergy: level 2 also heals 10 HP/s, level 3 20 HP/s.' },
  makakoyumi:   { base: 'w:bow:6', name: 'Makakoyumi', color: '#ff7a5a', wstats: { dmg: [4, 160], shots: 5, spread: 6, range: 2.8, spd: 14, pierce: 1, rate: 0.9 }, src: 'kitsune',
    desc: 'Divine Disfavor: 5 arrows of 4-160 each (20-800 total), true range 2.8 tiles. Forces Slowed while shooting.' },
  tezutsu:      { base: 'a:spell:5', name: 'Tezutsu Hanabi', color: '#ffb05a', mp: 100, cd: 1, ubonus: { hp: 50, vit: 5 }, src: 'kitsune', spirit: 'fire',
    desc: 'Light Show: hold Space for 0.75s to change modes.\nLight Show: summons an orbiting fire spirit that chases foes: 150-200 shotguns, plus 70-100 novas at level 2+. Lives 6/8/10s by level, 10s cooldown.\nFireworks Stockpile: hits up to 5 (+1 per 5 WIS over 33) foes in a 60° cone within 9 tiles for 175 (+11 per WIS over 33).\nEach hit sets off 3 shockblasts of 250 (+4.5 per VIT over 32) on 2 foes within 2 tiles. Shooting builds the stockpile, refreshing nearby spirits every 5s.' },
  kagenohikari: { base: 'g:wis:5', name: 'Kagenohikari', color: '#d8a8ff', bonus: { hp: 100, mp: 100, vit: 5, wis: 5 }, src: 'kitsune', spirit: 'any',
    desc: 'Assorted Spirit: your ability costs 10% less MP.\nOn ability use: summons a level 2 Friendly Spirit of a random colour (pink heals, blue slows, yellow curses), zapping foes within 3 tiles. 6s, every 1.5s.' },
  basicrod:     { base: 'g:hp:0', name: 'Basic Fishing Rod', color: '#c8a878', bonus: { hp: 10 }, fishing: 1, src: 'fishing', icon: 'rod', desc: 'Fishing 1: equip it at the fishing dock and shoot to cast 4 tiles away.' },
  introd:       { base: 'g:hp:2', name: 'Intermediate Fishing Rod', color: '#7ab8ff', bonus: { hp: 30, wis: 3 }, fishing: 2, src: 'fishing', icon: 'rod', desc: 'Fishing 2: casts faster and lands more catches.' },
  exprod:       { base: 'g:hp:4', name: 'Expert Fishing Rod', color: '#b47cff', bonus: { hp: 50, wis: 5 }, fishing: 3, src: 'fishing', icon: 'rod', desc: 'Fishing 3: quick casts and a sure hand.' },
  masterrod:    { base: 'g:hp:5', name: 'Master Fishing Rod', color: '#ffd34d', bonus: { hp: 70, wis: 7, vit: 3 }, fishing: 4, src: 'fishing', icon: 'rod', desc: 'Fishing 4: the finest rod in the village.' },
  fishaward:    { base: 'g:vit:5', name: 'Fishing Award', color: '#9ae0ff', bonus: { hp: 60, vit: 8, wis: 8 }, src: 'fishing', icon: 'medal', desc: 'Fishing Award: given by Umi for a truly remarkable catch.' },
};
for (const [k, U] of Object.entries(MOON_U)) { UNIQUES[k] = { ...U, fx: k, tpl: U.desc }; }

export const UNIQUE_IDS = Object.keys(UNIQUES);
export const UNIQUE_BY_SRC = {};
for (const [k, u] of Object.entries(UNIQUES)) (UNIQUE_BY_SRC[u.src] ||= []).push(k);
export const SET_BONUS = 'Set bonuses (same source): 2 pieces +4 DEF, 3 pieces +8 ATT and DEX, 4 pieces +60 HP and +40 MP.';

export const GUILD_RANKS = [{ name: 'Initiate', fame: 0 }, { name: 'Member', fame: 100 }, { name: 'Veteran', fame: 500 }, { name: 'Officer', fame: 1500 }, { name: 'Guildmaster', fame: 4000 }];
export const GUILD_MEMBERS = ['Brinn', 'Kestrel', 'Ovo', 'Marrow', 'Tessaly', 'Hob'];
export const NPC_LINES = [
  'Anyone seen a Loot Imp lately?', 'The godlands hit hard. Bring armor.', 'Feed your pets. They get stronger.', 'My vault is full again.',
  'Meteors in the highlands! Keep moving.', 'Just found a Phoenix Robe. Worth every death.', 'Quest board has some good gold today.',
  'Never fight the Warlord without a healer.', 'Trade post has a decent ring for once.', 'Who is farming the Sunken Hive?', 'Careful, the Brood Mother summons fast.',
];

/** Negative status effects carried on enemy projectiles, plus armor-piercing and wavy shots. */
const SE = { wisp: ['slowed', 3], spider: ['weak', 4], wraith: ['quiet', 4], golem: ['dazed', 3], horror: ['confused', 2.5], drake: ['bleeding', 5], gorgon: ['paralyzed', 1.2], voidling: ['sick', 5], wasp: ['bleeding', 4], priest: ['slowed', 3], colossus: ['bleeding', 4], bogtitan: ['sick', 5], forgemaster: ['dazed', 3], wailer: ['quiet', 3], shackle: ['slowed', 3], jailer: ['weak', 4], hollowwarden: ['paralyzed', 1], bloomling: ['sick', 4], gloamqueen: ['confused', 2], obelisk: ['dazed', 2], sentry: ['dazed', 2], halberdier: ['bleeding', 4], marshal: ['weak', 4], iceguard: ['slowed', 3], rimecaster: ['slowed', 3], rimewyrm: ['slowed', 4], stump: ['sick', 3], brazier: ['bleeding', 3], pod: ['sick', 4], cairn: ['dazed', 2], rod: ['dazed', 2], soulflame: ['weak', 3], thornmother: ['sick', 4], behemoth: ['bleeding', 4], hydra: ['sick', 4], passtitan: ['dazed', 3], herald: ['confused', 2], revenant: ['weak', 4], coral: ['slowed', 2], bonetotem: ['weak', 3], cocoon: ['slowed', 3], idol: ['sick', 3], vent: ['bleeding', 3], pylon: ['weak', 3], matriarch: ['slowed', 2], roc: ['dazed', 2], warrenking: ['bleeding', 3], stag: ['bleeding', 3], chieftain: ['weak', 3], weaver: ['slowed', 3], reveler: ['weak', 3], fireworker: ['dazed', 2], puppet: ['bleeding', 4], wagon: ['slowed', 2], ringmaster: ['dazed', 3] };
for (const [id, [k, t]] of Object.entries(SE)) ENEMIES[id].shoot.forEach((p) => { if (p.k !== 'summon') p.st = [k, t]; });
['seraph', 'dknight', 'warlord', 'tideseraph', 'maw', 'jailer', 'hollowwarden', 'obelisk', 'sentry', 'marshal', 'cairn', 'soulflame', 'passtitan', 'herald', 'revenant', 'pylon'].forEach((id) => ENEMIES[id].shoot.forEach((p) => { if (p.k === 'aim') p.ap = true; }));
['horror', 'maw', 'gorgon', 'tideseraph', 'colossus', 'shackle', 'hollowwarden', 'gloamqueen', 'bloomling', 'obelisk', 'bannerman', 'rimecaster', 'rimewyrm', 'pod', 'soulflame', 'thornmother', 'hydra', 'herald', 'revenant', 'cocoon', 'vent', 'pylon'].forEach((id) => ENEMIES[id].shoot.forEach((p) => { if (p.k === 'spiral' || p.k === 'ring') p.wave = true; }));
export const NEG_STATUS = ['slowed', 'weak', 'sick', 'dazed', 'quiet', 'bleeding', 'confused', 'paralyzed', 'broken', 'stunned', 'exposed', 'incombat', 'petstasis', 'drought', 'cursed'];

/** Class unlocks (none: every class is open). Skins and dyes are sold at the Merchant for gold. */
export const CLASS_UNLOCK = {}; // every class is open from the start
export const SKINS = {
  crimson: { name: 'Crimson Dye', color: '#b0242e', trim: '#ffb3a0', cost: 120, gold: 3000 },
  azure:   { name: 'Azure Dye',   color: '#2f6fc0', trim: '#a9d0ff', cost: 120, gold: 3000 },
  verdant: { name: 'Verdant Dye', color: '#2f8f4a', trim: '#c8f0a0', cost: 120, gold: 3000 },
  gilded:  { name: 'Gilded Dye',  color: '#c9a23a', trim: '#fff2b0', cost: 250, gold: 5000 },
  shadow:  { name: 'Shadow Dye',  color: '#2a2a35', trim: '#8a8aa0', cost: 250, gold: 5000 },
  ivory:   { name: 'Ivory Dye',   color: '#e8e2d0', trim: '#c9a23a', cost: 250, gold: 5000 },
  // skins: sold at the Merchant for gold (not fame); they redraw the whole character in a chibi style
  sakura:    { name: 'Sakura Schoolgirl', gold: 6000, anime: { hair: '#ffa8c8', style: 'twintails', outfit: '#1f2a5a', trim: '#ffffff', acc: '#d0303a', eyes: '#5a3aa0', extra: 'ribbon' } },
  ronin:     { name: 'Crimson Ronin', gold: 6000, anime: { hair: '#c82a2a', style: 'spiky', outfit: '#1a1a22', trim: '#e8e0d0', acc: '#e8e0d0', eyes: '#ffb030', extra: 'headband' } },
  starlight: { name: 'Starlight Magical Girl', gold: 8000, anime: { hair: '#c8a8ff', style: 'long', outfit: '#ffffff', trim: '#ff9ad0', acc: '#ff7ab8', eyes: '#ff5aa8', extra: 'bow' } },
  shrinemaid: { name: 'Shrine Maiden', gold: 6000, anime: { hair: '#1a1420', style: 'long', outfit: '#ffffff', trim: '#c8202a', acc: '#ffffff', eyes: '#a02a2a', extra: 'tie' } },
  acepilot:  { name: 'Ace Pilot', gold: 7000, anime: { hair: '#d8dce8', style: 'ponytail', outfit: '#2a2a30', trim: '#ff8a2a', acc: '#ff8a2a', eyes: '#3a8aff', extra: 'goggles' } },
  idolstar:  { name: 'Idol Star', gold: 8000, anime: { hair: '#ffd84a', style: 'long', outfit: '#ff5aa0', trim: '#ffffff', acc: '#ffffff', eyes: '#30b0ff', extra: 'star' } },
  nightninja: { name: 'Night Ninja', gold: 6000, anime: { hair: '#3a2a5a', style: 'short', outfit: '#2a2238', trim: '#8a5aff', acc: '#8a5aff', eyes: '#c8a8ff', extra: 'mask' } },
  frostdoll: { name: 'Frost Doll', gold: 9000, anime: { skin: '#fbf2ee', hair: '#eef0f8', style: 'hiplong', fringe: 'straight', outfit: '#1c2448', trim: '#4a7ae8', acc: '#3a6af0', eyes: '#8ad8ff', extra: 'bigbows', mouth: 'flat' } },
  crimsonofficer: { name: 'Crimson Officer', gold: 9000, anime: { skin: '#f8ece6', hair: '#d4d8e4', style: 'hiplong', outfit: '#20222e', trim: '#d8b050', acc: '#d8b050', eyes: '#d0202a', extra: 'military', mouth: 'flat' } },
  gothicwitch: { name: 'Gothic Witch', gold: 9000, anime: { skin: '#f6e8e2', hair: '#5a2a8a', style: 'long', fringe: 'heavy', outfit: '#1e1626', trim: '#8a4ac8', acc: '#a05ae0', eyes: '#c88aff', extra: 'gothic', mouth: 'smug' } },
  noblelady: { name: 'Noble Lady', gold: 9000, anime: { skin: '#fbeee2', hair: '#f4e4a8', style: 'long', outfit: '#e8e8f4', trim: '#3a4a8a', acc: '#d8b050', eyes: '#5a8ac8', extra: 'noble' } },
  bunrascal: { name: 'Bun Rascal', gold: 8000, anime: { skin: '#f8e0c8', hair: '#f0c860', style: 'buns', fringe: 'messy', outfit: '#d8b888', trim: '#c8a070', acc: '#2a2a3a', eyes: '#ffc020', extra: 'sailor', mouth: 'grin' } },
  foxspirit: { name: 'Fox Spirit', gold: 10000, anime: { hair: '#f4f0ff', style: 'long', outfit: '#f4f0ff', trim: '#ff8a4a', acc: '#ff8a4a', eyes: '#ffb030', extra: 'foxears' } },
};
/** Dungeon keys at the Merchant: every dungeon except the realm's final fortress. */
export const KEY_DUNGEONS = () => Object.keys(DUNGEONS).filter((d) => !DUNGEONS[d].finale);
export const keyPrice = (d) => 500 + (DUNGEONS[d]?.minLt || 1) * 300;

/** Class passives, applied in engine.js. */
export const PASSIVES = {
  pyromancer: ['Kindling', 'Your shots ignite enemies'],
  rogue: ['Backstab', '+25% damage to foes above 90% health'], archer: ['Eagle Eye', 'Your shots pierce one more foe'], wizard: ['Arcane Flow', 'Abilities cost 15% less MP'],
  warrior: ['Battle Fury', 'Kills grant 2s of Speedy'], priest: ['Devotion', 'Regenerate 1.5 extra MP per second'], knight: ['Bulwark', 'Immune to Stunned and Dazed'],
  paladin: ['Zeal', '+3 ATT and +3 WIS'], assassin: ['Venom', 'Your shots poison for 20% of their damage over 2s'], necromancer: ['Soul Harvest', 'Kills restore 3 MP'],
  huntress: ['Snare', '10% of your hits slow the foe for 2s'], mystic: ['Foresight', 'Immune to Paralyzed and Slowed'], trickster: ['Sleight', 'Using your ability grants 1.5s of Speedy'],
  sorcerer: ['Static', '10% of your hits arc to a nearby foe for half damage'], ninja: ['Swift', '+5 SPD'], samurai: ['Bushido', '+2 DEF and +2 ATT while above half health'],
  bard: ['Encore', '15% chance an ability costs no MP'], summoner: ['Kinship', 'Your summoned spirits last 50% longer'], kensei: ['Iai', 'The first volley after 1.5s without firing deals double damage'],
  druid: ['Rooted', 'Regenerate 3 HP per second while standing still'],
};

/**
 * Realm regions: the realm map is split into named regions (weighted by difficulty ring).
 * Each region has its own beacon, monster pool, themed set pieces, four wards and a roaming boss.
 * Breaking the wards weakens the boss when it rises. `extras` lists extra set pieces found in the region.
 */
export const REGIONS = [
  { id: 'coast', name: 'Pearl Coast', zone: 0, boss: 'matriarch', piece: 'coral', color: '#ffb0c0', pool: ['crab', 'gull', 'slime', 'pirate'], extras: ['nest', 'warcamp'] },
  { id: 'cliffs', name: 'Gull Cliffs', zone: 0, boss: 'roc', piece: 'windtotem', color: '#cfd8e3', pool: ['gull', 'crab', 'pirate'], extras: ['nest'] },
  { id: 'orchard', name: 'Sunken Orchard', zone: 1, boss: 'thornmother', piece: 'stump', color: '#7bc96a', pool: ['goblin', 'slime', 'wolf', 'forestgoblin'], extras: ['nest', 'feyring'] },
  { id: 'warrens', name: 'Goblin Warrens', zone: 1, boss: 'warrenking', piece: 'warren', color: '#b0b040', pool: ['goblin', 'imp', 'forestgoblin'], extras: ['warcamp', 'nest'] },
  { id: 'meadow', name: 'Ember Meadow', zone: 1, boss: 'stag', piece: 'kindle', color: '#ff9a5a', pool: ['imp', 'wolf'], extras: ['nest', 'wagon'] },
  { id: 'flats', name: 'Cinder Flats', zone: 2, boss: 'behemoth', piece: 'brazier', color: '#ff8a3a', pool: ['ogre', 'imp', 'wolf'], extras: ['warcamp'] },
  { id: 'marsh', name: 'Whispering Marsh', zone: 2, boss: 'hydra', piece: 'pod', color: '#9ad06a', pool: ['wisp', 'spider'], extras: ['nest', 'feyring'] },
  { id: 'bluffs', name: 'Ogre Bluffs', zone: 2, boss: 'chieftain', piece: 'bonetotem', color: '#c8985a', pool: ['ogre', 'wolf'], extras: ['warcamp', 'nest', 'wagon'] },
  { id: 'thicket', name: 'Gloam Thicket', zone: 2, boss: 'weaver', piece: 'cocoon', color: '#a08ae0', pool: ['spider', 'wisp'], extras: ['nest', 'feyring'] },
  { id: 'reach', name: "Gorgon's Reach", zone: 2, boss: 'gorgon', piece: 'idol', color: '#4fae6a', pool: ['spider', 'ogre', 'wisp'], extras: ['nest'] },
  { id: 'pass', name: 'Shattered Pass', zone: 3, boss: 'passtitan', piece: 'cairn', color: '#b0b0c0', pool: ['golem', 'ogre', 'drake'], extras: ['obelisk', 'nest'] },
  { id: 'spire', name: 'Stormspire', zone: 3, boss: 'herald', piece: 'rod', color: '#8ad8ff', pool: ['wraith', 'drake'], extras: ['nest'] },
  { id: 'throne', name: 'Ashen Throne', zone: 3, boss: 'revenant', piece: 'soulflame', color: '#c8a8ff', pool: ['wraith', 'golem'], extras: ['obelisk', 'warcamp'] },
  { id: 'magma', name: 'Magma Fields', zone: 3, boss: 'colossus', piece: 'vent', color: '#ff7a2a', pool: ['drake', 'golem', 'imp'], extras: ['nest'] },
  { id: 'crater', name: 'Godfall Crater', zone: 4, boss: 'warlord', piece: 'pylon', color: '#e0c0ff', pool: ['dknight', 'horror', 'seraph', 'drake'], extras: ['nest', 'warcamp'] },
];

ENEMIES.jester.shoot = ENEMIES.jester.phases[0].shoot;

/** Forest Maze: goblins, armored squirrels, mini butterflies, big squirrels and Mama Megamoth with her Mini Megamoths. */
Object.assign(ENEMIES, {
  forestgoblin: E('forestgoblin', 'Goblin', { hp: 230, def: 2, spd: 3.0, dmg: 14, xp: 22, lt: 1, ai: 'chase', range: 6, pal: ['#8a6a3a', '#3e6a2a'], shoot: [{ k: 'aim', n: 2, spread: 20, dmg: 14, spd: 9, cd: 1.1, range: 6 }] }),
  armorsquirrel: E('armorsquirrel', 'Armored Squirrel', { hp: 700, def: 10, spd: 3.2, dmg: 20, xp: 40, lt: 2, ai: 'orbit', range: 7, pal: ['#a8642c', '#8a8a96'], shoot: [{ k: 'aim', n: 3, spread: 30, dmg: 16, spd: 8, cd: 1.3, range: 7, look: 'coconut', sz: 0.9 }] }),
  minibutterfly: E('minibutterfly', 'Mini Butterfly', { hp: 580, def: 0, spd: 5.5, dmg: 8, r: 0.35, xp: 8, lt: 1, ai: 'orbit', range: 6, pal: ['#ff8ad8', '#6ad0ff'], shoot: [{ k: 'aim', n: 1, dmg: 8, spd: 10, cd: 0.9, range: 6, wave: 1 }] }),
  bigsquirrel: E('bigsquirrel', 'Big Squirrel', { hp: 3450, def: 6, spd: 2.6, dmg: 30, r: 1.0, xp: 120, lt: 2, ai: 'chase', range: 8, pal: ['#b8702c', '#5a3418'], shoot: [{ k: 'ring', n: 10, dmg: 22, spd: 6, cd: 2.2, look: 'coconut', sz: 1.1 }, { k: 'aim', n: 5, spread: 40, dmg: 20, spd: 8, cd: 1.4, range: 8, look: 'coconut', sz: 1 }] }),
  minimegamoth: E('minimegamoth', 'Mini Megamoth', { hp: 420, def: 0, spd: 4.5, dmg: 10, r: 0.4, xp: 12, lt: 1, ai: 'orbit', range: 7, pal: ['#c8a8ff', '#5a3a8a'], shoot: [{ k: 'aim', n: 1, dmg: 10, spd: 9, cd: 0.9, range: 7, wave: 1 }] }),
  megamoth: E('megamoth', 'Mama Megamoth', { boss: 1, hp: 19980, def: 5, spd: 3.2, dmg: 30, r: 1.2, xp: 1100, lt: 3, ai: 'chase', dust: 1, pal: ['#b090f0', '#4a2a6a', '#f0e0ff'], shoot: [] }),
});
/** Mama Megamoth's drops: tier 3-5 weapons, tier 1-2 abilities, tier 3-6 armour, tier 2-3 rings, common eggs and the Forest Maze uniques. */
ENEMIES.megamoth.loot = ({ mult, r, ench, unique }) => {
  const out = [], n = Math.max(2, Math.round((2 + Math.random() * 2) * mult));
  for (let i = 0; i < n; i++) { const k = Math.random(); out.push(ench(k < 0.35 ? r('weapon', 3, 5) : k < 0.55 ? r('ability', 1, 2) : k < 0.85 ? r('armor', 3, 6) : r('ring', 2, 3))); }
  if (Math.random() < 0.3 * Math.min(mult, 2)) out.push('egg:0');
  if (Math.random() < 0.35 * Math.min(mult, 1.5)) out.push(unique('maze'));
  return out;
};

/** Pirate Cave: pirates with cutlasses and cannons, parrots and monkeys, a giant crab mini-boss and Dreadstump. */
Object.assign(ENEMIES, {
  pirate: E('pirate', 'Pirate', { hp: 110, def: 2, spd: 2.6, dmg: 14, xp: 16, lt: 1, ai: 'chase', range: 6, pal: ['#c84a3a', '#3a2a24'], shoot: [{ k: 'aim', n: 1, dmg: 14, spd: 8, cd: 1.1, range: 6, look: 'cutlass' }] }),
  piratebrute: E('piratebrute', 'Pirate Swashbuckler', { hp: 230, def: 4, spd: 3.4, dmg: 24, xp: 40, lt: 1, ai: 'chase', range: 4, pal: ['#d8503a', '#2a2a3a'], shoot: [{ k: 'aim', n: 3, spread: 40, dmg: 20, spd: 9, cd: 0.9, range: 3.5, look: 'cutlass' }] }),
  piratecannoneer: E('piratecannoneer', 'Pirate Gunner', { hp: 240, def: 3, spd: 2.0, dmg: 18, xp: 40, lt: 1, ai: 'orbit', range: 9, pal: ['#3a5ad0', '#2a2a3a'], shoot: [{ k: 'aim', n: 1, dmg: 28, spd: 6.5, cd: 1.7, range: 10, look: 'cannon', sz: 1.5 }] }),
  parrot: E('parrot', 'Pirate Parrot', { hp: 250, def: 0, spd: 5, dmg: 10, r: 0.4, xp: 20, lt: 1, ai: 'orbit', range: 7, pal: ['#3ad06a', '#e8402a'], shoot: [{ k: 'aim', n: 1, dmg: 12, spd: 12, cd: 0.75, range: 7 }] }),
  monkey: E('monkey', 'Cave Monkey', { hp: 250, def: 1, spd: 4.4, dmg: 16, xp: 26, lt: 1, ai: 'chase', range: 6, pal: ['#8a5a32', '#e0b080'], shoot: [{ k: 'aim', n: 1, dmg: 15, spd: 8, cd: 1.2, range: 6, look: 'coconut', sz: 1.2 }] }),
  giantcrab: E('giantcrab', 'Colossal Crab', { keeper: 1, mini: 1, hp: 2300, def: 8, spd: 2.6, dmg: 40, r: 1.3, xp: 400, lt: 2, ai: 'orbit', pal: ['#e8603a', '#7a2a1a'], shoot: [] }),
  dreadstump: E('dreadstump', 'Dreadstump the Pirate King', { boss: 1, hp: 8070, def: 6, spd: 2.8, dmg: 30, r: 1.1, xp: 900, lt: 2, ai: 'retreat', stunImmune: 1, pal: ['#a8362c', '#2a1a14', '#ffd34d'], shoot: [] }),
});
/**
 * Dreadstump's drops: tier 2-4 weapons, tier 1-3 armour, tier 1 rings, common pet eggs and (sometimes) the Corsair Ring.
 * r(kind, lo, hi) builds one piece; ench(id) may enchant it like other gear.
 */
ENEMIES.dreadstump.loot = ({ mult, r, ench, unique }) => {
  const out = [], n = Math.max(2, Math.round((2 + Math.random() * 2) * mult));
  for (let i = 0; i < n; i++) { const k = Math.random(); out.push(ench(k < 0.45 ? r('weapon', 2, 4) : k < 0.85 ? r('armor', 1, 3) : r('ring', 1, 1))); }
  if (Math.random() < 0.3 * Math.min(mult, 2)) out.push('egg:0');
  if (Math.random() < 0.35 * Math.min(mult, 1.5)) out.push(unique('pirate'));
  return out;
};

/** Dungeon bosses run scripted, telegraphed bullet-hell patterns (see bosses.js) instead of generic shot lists. */
for (const [id, sc] of Object.entries(SCRIPTS)) { ENEMIES[id].script = sc; ENEMIES[id].shoot = []; delete ENEMIES[id].phases; }

/** Each dungeon has a Keeper mini-boss (two spawn per dungeon) that seals the boss chamber until slain. */
const KEEPER_NAMES = { crypt: 'Bone Keeper', hive: 'Hive Keeper', sanctum: 'Tide Keeper', forge: 'Furnace Keeper', mire: 'Bog Keeper', abyss: 'Void Keeper', gaol: 'Cell Keeper', gloam: 'Bloom Keeper', citadel: 'Gate Keeper', frost: 'Ice Keeper', fair: 'Fair Keeper' };
/** Keeper HP by dungeon: about 10 seconds of a well-geared player's fire at that dungeon's tier. */
const KEEPER_HP = { crypt: 4180, hive: 7220, mire: 7220, sanctum: 11370, forge: 11370, gaol: 16790, gloam: 16790, citadel: 16790, frost: 16790, fair: 16790, abyss: 16790 };
for (const [k, name] of Object.entries(KEEPER_NAMES)) {
  const id = `${k}keeper`; ENEMIES[id] = E(id, name, { keeper: 1, hp: KEEPER_HP[k] ?? 16790, def: 18, spd: 2.2, dmg: 45, r: 1.0, xp: 600, lt: 5, ai: 'orbit', pal: [DUNGEONS[k].color, DUNGEONS[k].floor], script: KEEPER_SCRIPTS[k], shoot: [] });
  DUNGEONS[k].keeper = id;
}

/** Where each dungeon's portal comes from (shown in the codex). */
export const DUNGEON_SOURCES = {
  pirate: ['Pirates around the Landing and the coast (about 25% of kills)'],
  maze: ['Goblins in the Goblin Warrens and the Sunken Orchard (about 20% of kills)'],
  crypt: ["Gorgon Queen, the boss of Gorgon's Reach", 'Any tier 2+ monster, rarely'],
  hive: ['Magma Colossus, the boss of the Magma Fields', 'Any tier 2+ monster, rarely'],
  sanctum: ['Any tier 2+ monster, rarely'],
  forge: ['Any tier 2+ monster, rarely'],
  mire: ['Any tier 2+ monster, rarely'],
  abyss: ['The Mad Warlord, the boss of Godfall Crater'],
  gaol: ['Hollow Wraiths (about 5% of kills)'],
  citadel: ['Doom Knights (about 4% of kills)'],
  frost: ['Stone Golems (about 4% of kills)'],
  gloam: ['The Fey Ring elder (set piece in the Orchard, Marsh and Thicket): guaranteed'],
  fair: ['Festival Wagon set pieces (Ember Meadow, Ogre Bluffs): guaranteed', 'The roaming Gilded Ringmaster event boss: guaranteed'],
  keep: ['The realm score reaching 100%'],
};

/** Monsters whose kills open each dungeon (codex pictures). 'any' means any tier 2+ monster, rarely. */
/**
 * Where an enemy can be met: realm beacon areas (beacon number = region order, as on the map), realm zones
 * outside the beacon areas, and dungeons. Returns lines of text for the codex.
 */
export function spawnInfo(id) {
  const L = [], beacon = [], boss = [], piece = [];
  REGIONS.forEach((r, i) => { const tag = r.name; if (r.pool.includes(id)) beacon.push(tag); if (r.boss === id) boss.push(tag); if (r.piece === id) piece.push(tag); });
  if (boss.length) L.push(`Boss of ${boss.join(', ')}`);
  if (piece.length) L.push(`Set piece of ${piece.join(', ')}`);
  if (beacon.length) L.push(`Roams ${beacon.join(', ')}`);
  const zb = ZONES.filter((z) => z.boss === id).map((z) => z.name), zs = ZONES.filter((z) => z.enemies.includes(id)).map((z) => z.name);
  if (zb.length) L.push(`Realm boss of the ${zb.join(', ')}`);
  if (zs.length) L.push(`Wild in the ${zs.join(', ')}`);
  for (const [k, d] of Object.entries(DUNGEONS)) { if (d.boss === id) L.push(`Boss of the ${d.name}`); else if (d.mini === id) L.push(`Mini-boss of the ${d.name}`); else if (d.heavy?.id === id) L.push(`Lives in the ${d.name}`); else if (d.keeper === id) L.push(`Keeper of the ${d.name}`); else if (d.mobs.includes(id)) L.push(`Lives in the ${d.name}`); }
  return L.length ? L : ['Appears only in special events'];
}
/** The realm monsters behind 'any': tier 2+ monsters that roam the realm (each kill has a small chance to open a portal). */
export const anyPortalMobs = () => { const L = new Set(); for (const r of REGIONS) r.pool.forEach((id) => L.add(id)); for (const z of ZONES) z.enemies.forEach((id) => L.add(id)); return [...L].filter((id) => ENEMIES[id] && ENEMIES[id].lt >= 2 && !ENEMIES[id].boss && !ENEMIES[id].setpiece).sort((a, b) => ENEMIES[a].lt - ENEMIES[b].lt); };
export const DUNGEON_SOURCE_IDS = { maze: ['forestgoblin'], pirate: ['pirate'], crypt: ['gorgon', 'any'], hive: ['colossus', 'any'], sanctum: ['any'], forge: ['any'], mire: ['any'], abyss: ['warlord'], gaol: ['wraith'], citadel: ['dknight'], frost: ['golem'], gloam: ['thistle'], fair: ['wagon', 'ringmaster'], keep: [] };

/** Moonlight Village: the Colossal Mantis, the Alluring Blossom set piece, the Ethereal Shrine realm boss, the dancers and Kitsune Umi. */
Object.assign(ENEMIES, {
  mantis: E('mantis', 'Colossal Mantis', { hp: 790, def: 40, spd: 1.7, dmg: 40, r: 0.95, xp: 420, lt: 5, ai: 'chase', range: 10, pal: ['#8ad84a', '#2a6a2a', '#e8ff9a'], shoot: [] }),
  blossom: E('blossom', 'Alluring Blossom', { hp: 30050, def: 60, spd: 0, dmg: 0, r: 1.3, xp: 4500, lt: 6, ai: 'turret', setpiece: 1, stunImmune: 1, immune: ['stun', 'daze', 'para'], pal: ['#ff7ab8', '#7a2a5a', '#fff0f8'], shoot: [] }),
  bloom: E('bloom', 'Bloom', { hp: 3740, def: 20, spd: 0, dmg: 30, r: 0.55, xp: 0, lt: 0, ai: 'turret', pal: ['#ffb0d8', '#4a9a3a'], shoot: [] }),
  eshrine: E('eshrine', 'Ethereal Shrine', { boss: 1, hp: 115000, def: 200, spd: 0, dmg: 0, r: 1.4, xp: 9000, lt: 6, ai: 'turret', stunImmune: 1, noRespawn: 1, immune: ['stun', 'daze', 'curse', 'broken', 'para'], pal: ['#e8ecf8', '#4a4a6a', '#9ad8ff'], shoot: [] }),
  shrinespirit: E('shrinespirit', 'Shrine Spirit', { hp: 1e9, def: 0, spd: 0, dmg: 40, r: 0.5, xp: 0, lt: 0, ai: 'turret', stunImmune: 1, pal: ['#ffb070', '#a04a20'], shoot: [] }),
  genji: E('genji', 'Sage Genji', { boss: 1, dancer: 1, hp: 180000, def: 0, spd: 3, dmg: 0, r: 0.9, xp: 3000, lt: 6, ai: 'turret', stunImmune: 1, pal: ['#3a7ad8', '#16264a', '#e8f4ff'], shoot: [] }),
  kaguya: E('kaguya', 'Drummer Kaguya', { boss: 1, dancer: 1, hp: 180000, def: 0, spd: 3, dmg: 0, r: 0.9, xp: 3000, lt: 6, ai: 'turret', stunImmune: 1, pal: ['#e8b030', '#7a2a1a', '#fff4c8'], shoot: [] }),
  miko: E('miko', 'Dancer Miko', { boss: 1, dancer: 1, hp: 180000, def: 0, spd: 3, dmg: 0, r: 0.9, xp: 3000, lt: 6, ai: 'turret', stunImmune: 1, pal: ['#ff8ac8', '#6a2a7a', '#fff0fa'], shoot: [] }),
  kitsune: E('kitsune', 'Kitsune Umi', { boss: 1, dancer: 1, hp: 180000, def: 0, spd: 3, dmg: 0, r: 0.9, xp: 5000, lt: 6, ai: 'turret', stunImmune: 1, pal: ['#ff8a4a', '#f4ecff', '#ffe08a'], shoot: [] }),
  moonbell: E('moonbell', 'Golden Bell', { hp: 1e9, def: 0, spd: 0, dmg: 0, r: 0.7, xp: 0, lt: 0, ai: 'turret', pal: ['#ffd34d', '#8a5a1a'], shoot: [] }),
});
DUNGEONS.village = { name: 'Moonlight Village', color: '#c8b8ff', floor: '#2a2a3e', wall: '#070912', rooms: 1, mobs: [], boss: 'genji', minLt: 6, cave: true, layout: 'village', hint: 'A moonlit festival village where three dancers perform for the spirits.' };
BOSS_PORTAL.eshrine = null; BOSS_PORTAL.genji = null; BOSS_PORTAL.kaguya = null; BOSS_PORTAL.miko = null; BOSS_PORTAL.kitsune = null;
for (const id of ['marsh', 'thicket', 'reach', 'pass', 'spire', 'throne']) REGIONS.find((r) => r.id === id).pool.push('mantis');
for (const id of ['thicket', 'reach', 'spire', 'throne']) REGIONS.find((r) => r.id === id).extras.push('blossom');
DUNGEON_SOURCES.village = ['Colossal Mantis in the Adept and Veteran areas (about 15% of kills)', 'Alluring Blossom set pieces: guaranteed', 'The Ethereal Shrine realm boss: guaranteed'];
DUNGEON_SOURCE_IDS.village = ['mantis', 'blossom', 'eshrine'];

/* ---------- Hall of Answered Prayers: an original boss rush (behaviour in prayer.js) ---------- */
const PRB = { boss: 1, noFinish: 1, def: 16, spd: 0, dmg: 0, ai: 'turret', stunImmune: 1, immune: ['stun', 'para', 'daze'], shoot: [] };
Object.assign(ENEMIES, {
  shrinemaiden: E('shrinemaiden', 'Wandering Shrine Maiden', { hp: 1050, def: 25, spd: 2.2, dmg: 40, r: 0.6, xp: 320, lt: 5, ai: 'wander', range: 9, pal: ['#f4f4ff', '#2a3a8a', '#ff9a4a'], shoot: [{ k: 'aim', n: 3, spread: 30, dmg: 38, spd: 7, cd: 1.1, range: 9 }, { k: 'ring', n: 10, dmg: 32, spd: 4.5, cd: 3, range: 9 }] }),
  lanternwarden: E('lanternwarden', 'The Lantern Warden', { ...PRB, hp: 57320, r: 1.3, xp: 1800, lt: 5, pal: ['#d8402a', '#3a1a14', '#ffd070'] }),
  chimetree: E('chimetree', 'The Chime Tree', { ...PRB, hp: 38210, r: 0.55, xp: 2200, lt: 5, pal: ['#8ae8ff', '#c8a040', '#e8faff'] }),
  kiteimp: E('kiteimp', 'The Kite Imp', { ...PRB, hp: 38210, r: 0.9, xp: 2600, lt: 6, pal: ['#f4ecd8', '#c82a2a', '#ffd84a'] }),
  giltcrane: E('giltcrane', 'The Gilded Crane', { ...PRB, hp: 38210, r: 1.2, xp: 4000, lt: 6, pal: ['#ffd84a', '#fff4d8', '#ff8a3a'] }),
  stormhound: E('stormhound', 'The Storm Hound', { ...PRB, hp: 38210, r: 1.1, xp: 2200, lt: 5, pal: ['#3a4a6a', '#ffe24a', '#5a6a8a'] }),
  lotuswheel: E('lotuswheel', 'The Lotus Wheel', { ...PRB, hp: 38210, r: 1.7, xp: 2600, lt: 6, pal: ['#ff7ab8', '#ffd84a', '#fff4fa'] }),
  komainu: E('komainu', 'The Stone Komainu', { ...PRB, hp: 57320, r: 1.4, xp: 4000, lt: 6, pal: ['#8a8a96', '#4a4a54', '#ffb04a'] }),
});
DUNGEONS.prayer = { name: 'Hall of Answered Prayers', color: '#ffd8a0', floor: '#3a2e2e', wall: '#120a0c', rooms: 1, mobs: [], boss: 'lanternwarden', minLt: 6, cave: true, layout: 'prayer', hint: 'A lone prayer hall. Ring its bell, choose a difficulty, and face a gatekeeper and one of two paths of guardians.' };
for (const id of ['marsh', 'reach', 'spire', 'pass']) REGIONS.find((r) => r.id === id).pool.push('shrinemaiden');
DUNGEON_SOURCES.prayer = ['Wandering Shrine Maiden in the Adept and Veteran areas (about 15% of kills)'];
DUNGEON_SOURCE_IDS.prayer = ['shrinemaiden'];

/* ---------- Hall of the Waning Moon: the second shrine hall (behaviour in waning.js and prayer.js) ---------- */
Object.assign(ENEMIES, {
  brasscrawler: E('brasscrawler', 'The Brass Crawler', { ...PRB, hp: 38210, r: 1.5, xp: 1800, lt: 5, pal: ['#c8a050', '#3a3a44', '#ff8a4a'] }),
  hollowarmor: E('hollowarmor', 'The Hollow Armor', { ...PRB, hp: 38210, r: 1.1, xp: 2200, lt: 5, pal: ['#9aa2b4', '#5a6070', '#8ad8ff'] }),
  votivecourt: E('votivecourt', 'The Five Votive Plaques', { ...PRB, hp: 5000, r: 0.05, xp: 600, lt: 5, pal: ['#c8945a', '#8a5a32', '#ff8a4a'] }),
  astronomer: E('astronomer', 'The Clockwork Astronomer', { ...PRB, hp: 38210, r: 1.0, xp: 2800, lt: 6, pal: ['#c8a050', '#2a3a6a', '#ffd84a'] }),
  eclipsemirror: E('eclipsemirror', 'The Eclipse Mirror', { ...PRB, hp: 95530, r: 1.6, xp: 4500, lt: 6, pal: ['#c8903a', '#0c0a14', '#ffe8b0'] }),
  skyleviathan: E('skyleviathan', 'The Sky Leviathan', { ...PRB, hp: 95530, r: 2.4, xp: 6000, lt: 6, pal: ['#4a4a58', '#8a6a3a', '#ffd870'] }),
});
for (let i = 0; i < 5; i++) ENEMIES['votive' + i] = E('votive' + i, ['Sun', 'Wave', 'Leaf', 'Flame', 'Moon'][i] + ' Plaque', { hp: 13810, def: 10, spd: 0, dmg: 0, r: 0.7, xp: 300, lt: 0, ai: 'turret', stunImmune: 1, pal: [['#ff8a4a', '#6ab8ff', '#7bdc6a', '#ff5a6a', '#d8c8ff'][i], '#8a5a32'], shoot: [] });
for (let i = 0; i < 4; i++) ENEMIES['planet' + i] = E('planet' + i, ['Ember', 'Tide', 'Gold', 'Dusk'][i] + ' Planet', { hp: 9970, def: 8, spd: 0, dmg: 0, r: 0.5, xp: 200, lt: 0, ai: 'turret', stunImmune: 1, pal: [['#ff8a5a', '#6ab8ff', '#ffd84a', '#b07aff'][i], '#2a2a3a'], shoot: [] });
DUNGEONS.waning = { name: 'Hall of the Waning Moon', color: '#b8c8ff', floor: '#2a2e3e', wall: '#0c0e18', rooms: 1, mobs: [], boss: 'brasscrawler', minLt: 6, cave: true, layout: 'prayer', hint: 'A moonlit shrine hall. Ring its bell for five guardians in a row, and, if you win, a sixth from above the clouds.' };
DUNGEON_SOURCES.prayer = ['Wandering Shrine Maiden in the Adept and Veteran areas (about 6% of kills)'];
DUNGEON_SOURCES.waning = ['Wandering Shrine Maiden in the Adept and Veteran areas (about 6% of kills)'];
DUNGEON_SOURCE_IDS.waning = ['shrinemaiden'];
/* ---------- Hall of Twin Dreams: a competitive split-field duel (behaviour in duel.js) ---------- */
DUNGEONS.duel = { name: 'Hall of Twin Dreams', color: '#ff9ad8', floor: '#2e2a3e', wall: '#0e0a18', rooms: 1, mobs: [], boss: 'shrinemaiden', minLt: 6, cave: true, layout: 'duel', hint: 'A hall of mirrors. Touch the twin mirror, choose a dream to wear, and out-duel five rival reflections in split-field danmaku.' };
DUNGEON_SOURCES.duel = ['Wandering Shrine Maiden in the Adept and Veteran areas (about 6% of kills)'];
DUNGEON_SOURCE_IDS.duel = ['shrinemaiden'];
/* ---------- Realm set pieces with houses (setpieces.js): mini bosses that guard them and open their dungeon ---------- */
/** Treasure rooms (treasure.js): the Gilded Mimic mini-boss and the harmless party slimes. The mimic's HP is set by dungeon tier when it wakes. */
Object.assign(ENEMIES, {
  gildedmimic: E('gildedmimic', 'Gilded Mimic', { treasure: 1, hp: 17000, def: 18, spd: 3, dmg: 55, r: 1, xp: 2500, lt: 6, ai: 'chase', range: 9, stunImmune: 1, pal: ['#ffd34d', '#7a4a1a'], shoot: [{ k: 'ring', n: 14, dmg: 45, spd: 6.5, cd: 2.4 }, { k: 'aim', n: 3, spread: 22, dmg: 55, spd: 9, cd: 1.2 }] }),
  partyslime: E('partyslime', 'Party Slime', { hp: 60, def: 0, spd: 1.4, dmg: 0, r: 0.5, xp: 0, lt: 0, ai: 'wander', pal: ['#ff7ab8', '#ffd34d', '#6ab8ff'], shoot: [] }),
});
Object.assign(ENEMIES, {
  gravewarden: E('gravewarden', 'Grave Warden', { setpiece: 1, hp: 6220, def: 14, spd: 1.6, dmg: 40, r: 0.9, xp: 1400, lt: 4, ai: 'orbit', range: 9, stunImmune: 1, pal: ['#8cc8b0', '#2b3a40'], shoot: [{ k: 'aim', n: 3, spread: 24, dmg: 45, spd: 8, cd: 1.2 }] }),
  wreckcaptain: E('wreckcaptain', 'Wreck Captain', { setpiece: 1, hp: 1370, def: 10, spd: 2, dmg: 35, r: 0.9, xp: 900, lt: 3, ai: 'chase', range: 9, stunImmune: 1, pal: ['#3a5a8a', '#e8d8b0'], shoot: [{ k: 'aim', n: 2, spread: 14, dmg: 40, spd: 9, cd: 1.1 }] }),
  rimesentinel: E('rimesentinel', 'Rime Sentinel', { setpiece: 1, hp: 15120, def: 26, spd: 1.2, dmg: 60, r: 1, xp: 2600, lt: 5, ai: 'orbit', range: 9, stunImmune: 1, pal: ['#bfe8ff', '#3a6a9a'], shoot: [{ k: 'aim', n: 4, spread: 30, dmg: 55, spd: 9, cd: 1.1 }] }),
  slagsmith: E('slagsmith', 'Slag Smith', { setpiece: 1, hp: 10480, def: 22, spd: 1.5, dmg: 60, r: 1, xp: 2200, lt: 5, ai: 'chase', range: 9, stunImmune: 1, pal: ['#ff8a3a', '#4a2a1a'], shoot: [{ k: 'aim', n: 3, spread: 20, dmg: 60, spd: 8, cd: 1.3 }] }),
  swarmqueen: E('swarmqueen', 'Swarm Queen', { setpiece: 1, hp: 3260, def: 12, spd: 2.2, dmg: 40, r: 0.9, xp: 1200, lt: 4, ai: 'orbit', range: 9, stunImmune: 1, pal: ['#e8c234', '#4a3a0a'], shoot: [{ k: 'spiral', n: 3, dmg: 35, spd: 6, cd: 0.3 }] }),
  gallowsghost: E('gallowsghost', 'Gallows Ghost', { setpiece: 1, hp: 11050, def: 18, spd: 2, dmg: 50, r: 0.9, xp: 2000, lt: 5, ai: 'orbit', range: 9, stunImmune: 1, pal: ['#c8c0ff', '#3a3450'], shoot: [{ k: 'aim', n: 3, spread: 18, dmg: 50, spd: 9, cd: 1.2 }] }),
});
for (const [sp, regs] of [['scpsite', ['bluffs', 'warrens', 'reach']], ['trenchrift', ['coast', 'cliffs', 'marsh']], ['chapel', ['orchard', 'marsh', 'thicket']], ['wreck', ['coast', 'cliffs']], ['iceshrine', ['pass', 'spire']], ['forgeruin', ['flats', 'magma']], ['hivemound', ['meadow', 'warrens']], ['gallows', ['reach', 'throne']]]) for (const id of regs) REGIONS.find((r) => r.id === id).extras.push(sp);
DUNGEON_SOURCES.crypt.unshift('Ruined Chapel set piece: its Grave Warden (60%)'); DUNGEON_SOURCES.pirate.unshift('Beached Wreck set piece: its Wreck Captain (60%)'); DUNGEON_SOURCES.frost.unshift('Frozen Shrine set piece: its Rime Sentinel (60%)');
DUNGEON_SOURCES.forge.unshift('Abandoned Forge set piece: its Slag Smith (60%)'); DUNGEON_SOURCES.hive.unshift('Hive Mound set piece: its Swarm Queen (60%)'); DUNGEON_SOURCES.gaol.unshift('Gallows Yard set piece: its Gallows Ghost (60%)');
for (const [d, b] of [['crypt', 'gravewarden'], ['pirate', 'wreckcaptain'], ['frost', 'rimesentinel'], ['forge', 'slagsmith'], ['hive', 'swarmqueen'], ['gaol', 'gallowsghost']]) DUNGEON_SOURCE_IDS[d] = [b, ...(DUNGEON_SOURCE_IDS[d] || [])];
/* ---------- The Putty Hollows: a clay cave (layout and behaviour in putty.js); the realm's Sinkhole set piece opens it ---------- */
Object.assign(ENEMIES, {
  puttycrawler: E('puttycrawler', 'Putty Crawler', { hp: 4040, def: 10, spd: 2.2, dmg: 30, r: 0.5, xp: 90, lt: 4, ai: 'chase', pal: ['#b8946a', '#5a3e22'], shoot: [{ k: 'aim', n: 2, spread: 16, dmg: 40, spd: 7, cd: 1.6, range: 7 }] }),
  cavebat: E('cavebat', 'Cave Bat', { hp: 4180, def: 4, spd: 4.2, dmg: 25, r: 0.45, xp: 70, lt: 4, ai: 'orbit', pal: ['#4a3a3a', '#a87a6a'], shoot: [{ k: 'aim', n: 1, dmg: 35, spd: 10, cd: 1.1, range: 7 }] }),
  clayblob: E('clayblob', 'Clay Blob', { hp: 4000, def: 12, spd: 1.6, dmg: 35, r: 0.6, xp: 110, lt: 4, ai: 'chase', pal: ['#c8a070', '#6a4a2a'], shoot: [{ k: 'ring', n: 8, dmg: 38, spd: 4.5, cd: 2.4 }] }),
  claybit: E('claybit', 'Clay Bit', { hp: 1450, def: 4, spd: 2.8, dmg: 25, r: 0.4, xp: 30, lt: 0, ai: 'chase', pal: ['#d8b080', '#6a4a2a'], shoot: [{ k: 'aim', n: 1, dmg: 30, spd: 7, cd: 1.4, range: 6 }] }),
  chertgolem: E('chertgolem', 'Chert Golem', { hp: 11340, def: 24, spd: 1.4, dmg: 60, r: 0.9, xp: 500, lt: 5, ai: 'chase', pal: ['#8a8a90', '#3a3a44'], shoot: [{ k: 'aim', n: 5, spread: 50, dmg: 55, spd: 8, cd: 1.5 }, { k: 'ring', n: 12, dmg: 45, spd: 5, cd: 3 }] }),
  claymaw: E('claymaw', 'The Claymaw', { boss: 1, hp: 65600, def: 22, spd: 0, dmg: 70, r: 1.5, xp: 4200, lt: 6, ai: 'turret', stunImmune: 1, immune: ['stun', 'para', 'daze'], pal: ['#b8946a', '#3a2a1a'], shoot: [] }),
  sinkhole: E('sinkhole', 'Hot Clay Sinkhole', { hp: 25830, def: 30, spd: 0, dmg: 0, r: 1.4, xp: 2600, lt: 5, ai: 'turret', setpiece: 1, stunImmune: 1, immune: ['stun', 'daze', 'para'], pal: ['#6a4e32', '#1a1008'], shoot: [] }),
});
DUNGEONS.putty = { name: 'The Putty Hollows', color: '#d8b080', floor: '#6a5038', wall: '#24180e', rooms: 5, mobs: ['puttycrawler', 'cavebat', 'clayblob'], boss: 'claymaw', minLt: 5, layout: 'putty', cave: true, hint: 'A dark clay cave of slides, tubes and body-tight crawls. Its guardian waits in a chamber you can only drop into.' };
DUNGEON_SOURCES.putty = ['Hot Clay Sinkhole set piece in Cinder Flats, Ogre Bluffs and Shattered Pass'];
DUNGEON_SOURCE_IDS.putty = ['sinkhole'];
for (const id of ['flats', 'bluffs', 'pass']) REGIONS.find((r) => r.id === id).extras.push('sinkhole');
/* ---------- The Hadal Trench: a descent through the ocean's depth zones (layout and behaviour in trench.js); the Abyssal Rift set piece opens it ---------- */
Object.assign(ENEMIES, {
  reefdart: E('reefdart', 'Reef Dart', { hp: 4130, def: 6, spd: 4, dmg: 35, r: 0.5, xp: 120, lt: 5, ai: 'orbit', range: 8, pal: ['#ffb04a', '#2a6a8a'], shoot: [{ k: 'aim', n: 2, spread: 12, dmg: 45, spd: 10, cd: 1.1 }] }),
  glassjelly: E('glassjelly', 'Glass Jelly', { hp: 4130, def: 6, spd: 0.9, dmg: 30, r: 0.6, xp: 120, lt: 5, ai: 'orbit', range: 7, glow: '#c8a0ff', pal: ['#e0c8ff', '#8a6ab8'], shoot: [] }),
  hatchetfish: E('hatchetfish', 'Hatchetfish', { hp: 4690, def: 12, spd: 3.4, dmg: 40, r: 0.5, xp: 140, lt: 5, ai: 'orbit', range: 9, glow: '#bfe8ff', pal: ['#c8d8e8', '#4a5a7a'], shoot: [{ k: 'aim', n: 3, spread: 24, dmg: 45, spd: 9, cd: 1.2 }] }),
  siphonchain: E('siphonchain', 'Siphon Chain', { hp: 4690, def: 12, spd: 0.8, dmg: 40, r: 0.6, xp: 140, lt: 5, ai: 'chase', range: 8, glow: '#ff9ad0', pal: ['#ff9ad0', '#6a2a5a'], shoot: [{ k: 'spiral', n: 3, dmg: 40, spd: 5, cd: 0.25 }] }),
  anglerkin: E('anglerkin', 'Anglerkin', { hp: 4690, def: 12, spd: 2, dmg: 45, r: 0.6, xp: 150, lt: 5, ai: 'chase', range: 9, glow: '#9affd8', pal: ['#2a3a4a', '#0a141e'], shoot: [] }),
  gulpereel: E('gulpereel', 'Gulper Eel', { hp: 4860, def: 16, spd: 3, dmg: 50, r: 0.7, xp: 160, lt: 5, ai: 'chase', range: 8, glow: '#ff6a8a', pal: ['#1a1a2a', '#3a2a4a'], shoot: [] }),
  isopod: E('isopod', 'Giant Isopod', { hp: 4860, def: 24, spd: 1.4, dmg: 50, r: 0.7, xp: 160, lt: 5, ai: 'chase', range: 8, pal: ['#c8ccd8', '#5a5e6e'], shoot: [{ k: 'aim', n: 3, spread: 30, dmg: 45, spd: 7, cd: 1.5 }] }),
  tripodfish: E('tripodfish', 'Tripod Fish', { hp: 4130, def: 6, spd: 0, dmg: 40, r: 0.5, xp: 140, lt: 5, ai: 'turret', range: 15, pal: ['#a8b0c0', '#3a4050'], shoot: [] }),
  snailfish: E('snailfish', 'Hadal Snailfish', { hp: 4130, def: 6, spd: 3.6, dmg: 40, r: 0.5, xp: 150, lt: 5, ai: 'orbit', range: 8, glow: '#f0e8ff', pal: ['#f0e0f0', '#a890b0'], shoot: [{ k: 'aim', n: 2, spread: 14, dmg: 45, spd: 9, cd: 1.1 }] }),
  ventcrab: E('ventcrab', 'Vent Crab', { hp: 4860, def: 24, spd: 1.6, dmg: 50, r: 0.6, xp: 160, lt: 5, ai: 'chase', range: 8, pal: ['#e8e0d0', '#8a3a2a'], shoot: [{ k: 'ring', n: 8, dmg: 45, spd: 5, cd: 2.2 }] }),
  bathysquid: E('bathysquid', 'Colossal Bathysquid', { hp: 20150, def: 18, spd: 1.8, dmg: 55, r: 1.3, xp: 900, lt: 5, ai: 'turret', stunImmune: 1, glow: '#ff9ab8', pal: ['#c85a6a', '#7a2a3a'], shoot: [] }),
  lanternmaw: E('lanternmaw', 'The Lanternmaw', { boss: 1, hp: 64820, def: 24, spd: 0, dmg: 70, r: 1.6, xp: 4800, lt: 6, ai: 'turret', stunImmune: 1, immune: ['stun', 'para', 'daze'], glow: '#9affd8', pal: ['#16283a', '#06101a'], shoot: [] }),
  abyssrift: E('abyssrift', 'Abyssal Rift', { hp: 19920, def: 24, spd: 0, dmg: 0, r: 1.4, xp: 2600, lt: 5, ai: 'turret', setpiece: 1, stunImmune: 1, immune: ['stun', 'daze', 'para'], pal: ['#2a4250', '#02060c'], shoot: [] }),
});
DUNGEONS.trench = { name: 'The Hadal Trench', color: '#3ab8d8', floor: '#13283e', wall: '#08141f', rooms: 7, mobs: ['reefdart', 'hatchetfish', 'anglerkin', 'isopod', 'snailfish'], boss: 'lanternmaw', mini: 'bathysquid', minLt: 5, layout: 'trench', cave: true, hint: 'A descent through the depth zones of the deepest ocean trench: ever darker, ever heavier. Rest in the bubble columns.' };
DUNGEON_SOURCES.trench = ['Abyssal Rift set piece on the Pearl Coast, Gull Cliffs and Whispering Marsh'];
DUNGEON_SOURCE_IDS.trench = ['abyssrift'];
/* ---------- Secure Contain Protect: a containment chamber; three anomalies breach one after another (scp.js) ---------- */
Object.assign(ENEMIES, {
  scp000: E('scp000', 'SCP-000', { boss: 1, hp: 30000, def: 18, spd: 0, dmg: 60, r: 1.3, xp: 2200, lt: 6, ai: 'turret', stunImmune: 1, immune: ['stun', 'para', 'daze'], pal: ['#1a1a1a', '#d8d8d8'], shoot: [] }),
  scp001: E('scp001', 'SCP-001', { boss: 1, hp: 34000, def: 22, spd: 0, dmg: 65, r: 1.5, xp: 2400, lt: 6, ai: 'turret', stunImmune: 1, immune: ['stun', 'para', 'daze'], pal: ['#ffe8a0', '#ff8a2a'], shoot: [] }),
  scp002: E('scp002', 'SCP-002', { boss: 1, hp: 32000, def: 20, spd: 0, dmg: 60, r: 1.5, xp: 2200, lt: 6, ai: 'turret', stunImmune: 1, immune: ['stun', 'para', 'daze'], pal: ['#b85a5a', '#6a2a2a'], shoot: [] }),
  scp003: E('scp003', 'SCP-003', { boss: 1, hp: 30000, def: 22, spd: 0, dmg: 60, r: 1.5, xp: 2200, lt: 6, ai: 'turret', stunImmune: 1, immune: ['stun', 'para', 'daze'], pal: ['#2a5a34', '#6aff9a'], shoot: [] }),
  scp004: E('scp004', 'SCP-004', { boss: 1, hp: 30000, def: 20, spd: 0, dmg: 60, r: 1.4, xp: 2200, lt: 6, ai: 'turret', stunImmune: 1, immune: ['stun', 'para', 'daze'], pal: ['#7a4a2a', '#b8703a'], shoot: [] }),
  scp005: E('scp005', 'SCP-005', { boss: 1, hp: 28000, def: 18, spd: 0, dmg: 60, r: 1.2, xp: 2200, lt: 6, ai: 'turret', stunImmune: 1, immune: ['stun', 'para', 'daze'], pal: ['#d8c080', '#5a4a20'], shoot: [] }),
  scp006: E('scp006', 'SCP-006', { boss: 1, hp: 30000, def: 16, spd: 0, dmg: 60, r: 1.5, xp: 2200, lt: 6, ai: 'turret', stunImmune: 1, immune: ['stun', 'para', 'daze'], pal: ['#5ab0e8', '#4a5a4a'], shoot: [] }),
  scp007: E('scp007', 'SCP-007', { boss: 1, hp: 30000, def: 20, spd: 0, dmg: 60, r: 1.2, xp: 2200, lt: 6, ai: 'turret', stunImmune: 1, immune: ['stun', 'para', 'daze'], pal: ['#3a7ae8', '#3a3a48'], shoot: [] }),
  scp008: E('scp008', 'SCP-008', { boss: 1, hp: 30000, def: 18, spd: 0, dmg: 60, r: 1.2, xp: 2200, lt: 6, ai: 'turret', stunImmune: 1, immune: ['stun', 'para', 'daze'], pal: ['#8ad84a', '#d8c040'], shoot: [] }),
  scp009: E('scp009', 'SCP-009', { boss: 1, hp: 30000, def: 24, spd: 0, dmg: 60, r: 1.3, xp: 2200, lt: 6, ai: 'turret', stunImmune: 1, immune: ['stun', 'para', 'daze'], pal: ['#c81a2a', '#ff9aa8'], shoot: [] }),
  scp010: E('scp010', 'SCP-010', { boss: 1, hp: 26000, def: 18, spd: 0, dmg: 60, r: 1.2, xp: 2200, lt: 6, ai: 'turret', stunImmune: 1, immune: ['stun', 'para', 'daze'], pal: ['#c8a0ff', '#2a2a34'], shoot: [] }),
  scppuppet: E('scppuppet', 'Collared Thrall', { hp: 3200, def: 10, spd: 2.4, dmg: 45, r: 0.5, xp: 120, lt: 5, ai: 'escort', range: 10, pal: ['#c8a0ff', '#4a3a5a'], shoot: [] }),
  scpflesh: E('scpflesh', 'Flesh Growth', { hp: 2600, def: 6, spd: 1.4, dmg: 40, r: 0.5, xp: 100, lt: 5, ai: 'chase', range: 8, pal: ['#d87a7a', '#6a2a2a'], shoot: [] }),
  scpzombie: E('scpzombie', 'Infected', { hp: 2200, def: 4, spd: 2.2, dmg: 45, r: 0.5, xp: 90, lt: 5, ai: 'chase', range: 8, pal: ['#8ad84a', '#5a6a4a'], shoot: [] }),
  sitedrone: E('sitedrone', 'Containment Drone', { hp: 19920, def: 24, spd: 0, dmg: 0, r: 1.2, xp: 2600, lt: 5, ai: 'turret', setpiece: 1, stunImmune: 1, immune: ['stun', 'daze', 'para'], range: 10, pal: ['#5a5e68', '#e8c02a'], shoot: [{ k: 'aim', n: 3, spread: 16, dmg: 50, spd: 9, cd: 1.1 }] }),
});
for (const k of ['scp000', 'scp001', 'scp002', 'scp003', 'scp004', 'scp005', 'scp006', 'scp007', 'scp008', 'scp009', 'scp010']) ENEMIES[k].scpU = Object.keys(UNIQUES).filter((u) => UNIQUES[u].scp === k);
DUNGEONS.scp = { name: 'Secure Contain Protect', color: '#e8c02a', floor: '#4a4e56', wall: '#2a2c32', rooms: 1, mobs: [], boss: 'scp001', minLt: 5, layout: 'scp', cave: true, hint: 'A containment chamber. Three cells, three anomalies, released one after another. Inspired by the SCP Foundation.' };
DUNGEON_SOURCES.scp = ['Breached Site set piece in the Ogre Bluffs, Goblin Warrens and Gorgon\'s Reach'];
DUNGEON_SOURCE_IDS.scp = ['sitedrone'];
/* ---------- Hall of Eternal Blossoms: the fourth shrine hall (behaviour in bloom.js and prayer.js) ---------- */
Object.assign(ENEMIES, {
  lbramble: E('lbramble', 'The Bramble Sprite', { ...PRB, hp: 57320, r: 0.8, xp: 1500, lt: 5, pal: ['#4a9a4a', '#8a5ac8', '#9adc6a'] }),
  lbat: E('lbat', 'The Crimson Lake Bat', { ...PRB, hp: 38210, r: 0.9, xp: 1900, lt: 5, pal: ['#8a1a2a', '#4a1a2a', '#ff4a5a'] }),
  lgate: E('lgate', 'The Checkered Gatekeeper', { ...PRB, hp: 38210, r: 0.9, xp: 2300, lt: 5, pal: ['#2a2430', '#e8e0f0', '#e8c870'] }),
  lwitch: E('lwitch', 'The Starlit Witch', { ...PRB, hp: 38210, r: 0.9, xp: 2800, lt: 6, pal: ['#2a2a3a', '#e8c060', '#ffd84a'] }),
  lkeeper: E('lkeeper', 'The Orb Keeper', { ...PRB, hp: 114640, r: 0.9, xp: 2800, lt: 6, pal: ['#6a4aa8', '#f4f4ff', '#3a2a5a'] }),
  lflorist: E('lflorist', 'The Parasol Florist', { ...PRB, hp: 57320, r: 1, xp: 3400, lt: 6, pal: ['#f4e8d8', '#b8a0e8', '#ff8ab8'] }),
  lbloom: E('lbloom', 'The Florist in Full Bloom', { ...PRB, hp: 152850, r: 1, xp: 5200, lt: 6, pal: ['#f4e8d8', '#b8a0e8', '#ff6aa8'] }),
  lorb: E('lorb', 'The Nameless Orb', { ...PRB, hp: 38210, r: 0.9, xp: 1500, lt: 6, pal: ['#4a8ab8', '#c8f0ff', '#ffffff'] }),
  lmaid: E('lmaid', 'The Younger Dream Maid', { ...PRB, hp: 38210, r: 0.9, xp: 4000, lt: 6, pal: ['#1a2a5a', '#d8dce8', '#3ac8c8'] }),
  langel: E('langel', 'The Elder Dream Angel', { ...PRB, hp: 38210, r: 1.1, xp: 6000, lt: 6, pal: ['#3a5ac8', '#f4f4ff', '#ffd84a'] }),
  lbloomtwin: E('lbloomtwin', 'The Second Florist', { hp: 1e9, def: 0, spd: 0, dmg: 0, r: 1, xp: 0, lt: 0, ai: 'turret', stunImmune: 1, immune: ['stun', 'para', 'daze'], pal: ['#f4e8d8', '#b8a0e8'], shoot: [] }),
  lmissile: E('lmissile', 'Petal Missile', { hp: 300, def: 0, spd: 0, dmg: 0, r: 0.35, xp: 0, lt: 0, ai: 'turret', stunImmune: 1, pal: ['#ff6aa8', '#3a3a44'], shoot: [] }),
});
for (let i = 0; i < 4; i++) ENEMIES['lbit' + i] = E('lbit' + i, ['Sun', 'Ember', 'Frost', 'Dusk'][i] + ' Satellite', { hp: 7980, def: 8, spd: 0, dmg: 0, r: 0.45, xp: 200, lt: 0, ai: 'turret', stunImmune: 1, pal: [['#ffd84a', '#ff8a4a', '#8ad8ff', '#c8a0ff'][i], '#2a2a3a'], shoot: [] });
DUNGEONS.bloomhall = { name: 'Hall of Eternal Blossoms', color: '#ffb0d8', floor: '#2e2a26', wall: '#120e0c', rooms: 1, mobs: [], boss: 'lbramble', minLt: 6, cave: true, layout: 'prayer', hint: 'A shrine hall full of flowers. Ring its bell for six guardians (you choose your fourth rival), then a dream within the dream.' };
DUNGEON_SOURCES.bloomhall = ['Wandering Shrine Maiden in the Adept and Veteran areas (about 6% of kills)'];
DUNGEON_SOURCE_IDS.bloomhall = ['shrinemaiden'];
