# Ashen Realm

An original top-down bullet-hell action RPG built with React, Vite and SCSS. Single-player, saved in `localStorage`.
Inspired by the genre of "Realm of the Mad God"-style games; all names, stats and art here are original and generated procedurally on canvas.

    npm install
    npm run dev

## Controls
WASD move (relative to the camera), mouse aim and hold to shoot, Space ability, F interact (portals, shrines, vault and other Nexus stations),
Left Shift rotate camera left, C rotate right, G reset camera, Q / E use inventory slots 1 and 2, 3-8 use inventory slots 3-8,
scroll anywhere (or use the minimap's +/- buttons) to zoom the minimap, T (or click the minimap) for the world map, hold Left Ctrl to show the contents of all bags on screen, Z toggles autofire, X off-centers the camera upward, V / B drink health / mana potions from the belt under your inventory, H opens the codex (dungeon sources, bosses and drops; hover a monster to see which regions, zones and dungeons it appears in), G resets the camera (browser shortcuts like Ctrl+D are blocked while playing), Enter chat (try /help), X codex, M mute, R escape to Nexus,
drag items to move or drop on the ground, double-click to equip/drink/hatch.

## Dungeon bosses
Every dungeon boss runs its own script of telegraphed bullet-hell moves (src/game/bosses.js): rings with an aimed safe gap, walls with a gap away from you, rotating spirals, slow rings with several gaps, ground circles that burst after a warning, red-lane charges, sweeping beams, homing orbs and aimed streams. Each boss has 2 or 3 phases. Bosses never summon at random: minions arrive in deliberate formations (flanking you, behind you, around the boss or in the arena corners) after their spots light up, stay put, fire their own crossfire or ring pattern, and expire. Two Keeper mini-bosses at checkpoint rooms seal the boss (blue ring) until both fall.

Layouts are structured: a main path of 6 to 9 rooms on a grid (small entrance, shaped combat rooms, an open octagonal boss arena) joined by straight corridors, plus side wings one or two rooms deep. Rooms are plain encounters: open packs, trap halls, and two keeper rooms. There are no turret galleries and no elite loot carriers. Loot only comes from normal drop chances, and keepers don't guarantee a bag. Nothing ever seals, so you can always rush on. Side wings hold ordinary packs. Bosses walk to the middle of the arena to cast bullet-hell patterns, chase you while ground circles drop, back away while their homing orbs hunt you, and never leave their arena. Nothing rains from the sky in dungeons. Leaving a dungeon puts you back in the realm next to the Landing beacon.

## Pirate Cave
- Opened by Pirates, a band of which lurks just outside the Landing (and roams the coast); about a quarter of pirate kills open a Pirate Cave portal.
- Layout: about 17-21 organic cave rooms (round sand coves, dirt chambers, dark grottos) grown out from the spawn cove and joined by tunnels, all ringed by shallow water, ending at Dreadstump's pirate ship: a long plank deck with a pointed bow, a mast in the middle and six deck cannons (four near the bow, two at the stern) that fire down the deck in lanes.
- Monsters: Pirate Swashbucklers rush in with cutlass slashes, Pirate Gunners keep their distance and fire cannonballs, Pirate Parrots circle and peck, Cave Monkeys charge and throw coconuts.
- Mini-boss: the Colossal Crab waits in one random room (never the spawn or the boss room), circling you while it lobs huge cannonballs and armor-breaking shell shards (rings with a gap, rotating crosses). Armor Broken sets your DEF to 0 for a few seconds.
- Boss: Dreadstump the Pirate King (1,000 HP, 6 DEF, immune to stasis), with taunts in a speech bubble. Phase 1: rapid yellow shots while keeping his distance. Phase 2: circles you, alternating cutlass slashes and cannonballs; sometimes flashes red, shouts "Eat cannonballs!", armors up and fires three large fast cannonballs. Phase 3: runs to the far side of the ship, "Fire the cannons!", and circles the mast alternating paired slashes and triple cannonballs while the deck cannons fire. Phase 4: armored (+50% DEF) with the same pattern, plus red-flash broadsides of large cannonballs and rings of small ones, each with an insult.
- Drops: tier 2-4 weapons, tier 1-3 armour, tier 1 rings, common pet eggs and the unique Corsair Ring (+20 HP, +2 DEF; The King's Treasure: +80 HP, and shooting below 25% HP grants +8 ATT and +8 DEF for 8 seconds, longer with DEF).
- All bosses (and keepers and the crab) now wait until you enter their room or come within 7 tiles; damaging one also wakes it.
- Decoration: barrels, crates, treasure chests, skulls, torches, rocks and shells in the coves, glowing crystals in the dark grottos, rocks in the water, barrels and rope on deck.

Every dungeon room is now a plain fight: there are no ambush rooms, free healing shrines or treasure-bag rooms any more.

## Forest Maze
- Opened by Goblins (a new enemy living in the Goblin Warrens and the Sunken Orchard); about 1 in 5 goblin kills opens a Forest Maze portal.
- Layout: a grid maze of 16-19 blob-shaped grass glades grown out from the spawn glade, joined by short paths with a couple of loops, walled in by dark leafy hedges. Lone trees stand in the glades, with flowers, ferns, mushrooms and fallen logs. The deepest glade is Mama Megamoth's square clearing.
- Monsters: Goblins, Armored Squirrels (high DEF, acorn volleys), Mini Butterflies (fast, wavy shots) and two Big Squirrels per maze.
- Boss: Mama Megamoth (750 HP, 5 DEF), trailing Stunning Moth Dust wherever she moves (Stunned: you cannot shoot) and calling in mini butterflies now and then. Phase 1: charges at you, pausing between charges, with a squad of Mini Megamoths firing unstable (wavy) shots. Phase 2: retreats to the middle and circles in place; one group of Mini Megamoths circles her (each heals her 5 HP/s) and one chases you (10 HP/s each); she is invulnerable until all of them are dead. Phase 3: flashes red, releases an unavoidable stunning nova, then chases you with 4-way shotguns of unstable bullets. Boss phases never go backwards, even if she is healed.
- Drops: tier 3-5 weapons, tier 1-2 abilities, tier 3-6 armour, tier 2-3 rings, common pet eggs, and the uniques Bramble Bow (3 wavy piercing shots, 10 degree gap, 26-38 damage, 7.04 tiles, 135% rate of fire, armor-piercing) and Cocoon Quiver (60 MP; 2 piercing arrows, 5 degree gap, that pass through cover and paralyze for 2s, 150-250 damage +6.5 per SPD over 41, 7.7 tiles).

## Moonlight Village
- Sources:
  - The Colossal Mantis roams adept and veteran areas and drops the portal 15% of the time. It alternates between chasing you while firing 4 converging shots that inflict Exposed and wandering while firing a 5-wave spread.
  - The Alluring Blossom is a realm set piece that always drops the portal. It is rooted above a rose and cycles through bullet patterns that leech health. Its 4 Blooms circle it and can only be disabled for a while, never killed. It has 50,000 HP and DEF 60, so low-tier weapons barely scratch it.
  - The Ethereal Shrine is a realm boss that also drops the portal.
- Ethereal Shrine:
  - It stands on a dark-stone patch ringed by bamboo and shows on the minimap as a white helmet.
  - It sleeps for up to 2 minutes, with a countdown shown above it. Wisps appear nearby every few seconds. Touch them, or let them drift to the shrine; each one cuts 15 seconds off the timer.
  - Its stats are endgame-level (115,000 HP, DEF 200), so use the lantern and top-tier gear.
  - Its orbiting lantern heals you and purges Bleeding. Staying by the lantern strips the shrine's Armored, then Curses it, then breaks its armor. Step off and the effects revert.
  - Phases: shotguns at first. At 85%, six spirits turn hostile. At 40%, converging double rings. It is briefly invulnerable between phases.
  - When it dies, it collapses into the portal and does not respawn.
- Village layout (fixed, not random): spawn clearing, tutorial street, the dance arena, fishing dock, shrine, rice field. Two hidden paths lead to the Challenge Gate (left) and the Tutorial Skip (lower right). The Resting Grounds are hidden behind water.
- Village Girl Umi guides you:
  - The tutorial is 3 lantern warmups. Afterwards, Umi offers Tofu, and eating it near her starts Leisurely mode: +150 HP, Healing during the fight, shorter dances, worse loot, no Kitsune Umi.
  - The Tutorial Skip is a hard lantern trial. Finishing it sends you to the arena and gives up Leisurely mode.
  - The Challenge Gate bell: shoot it before the dance for Challenge mode. You get Pet Stasis for the whole fight and an extra loot bag.
- The Moonlight Dance:
  - Sage Genji, Drummer Kaguya and Dancer Miko perform in random order. The first dancer does 1 Damage and 1 Danmaku phase, the later two do 2 of each, and the last one adds a Last Word.
  - A meter shows the current attack. Damage phases (Armor Broken) speed up with your DPS. Danmaku phases (invulnerable, with each dancer's aura) speed up while you stay near the Lantern.
  - Every named attack comes in variations: mirrored spins, walls and seals turned 90 degrees, Genji's Y or inverted Y, and moved safe lanes. Each phase picks one at random.
  - Supporting dancers: during Damage phases, dancers who have already performed make their own passes, one at a time.
    - Genji crosses the arena shedding droplet curtains.
    - Kaguya spins around the rim firing lightning inward.
    - Miko crosses corner to corner, leaving petals that bloom outward and firing leaf pairs.
    - Their shots end with the phase.
  - Pattern changes from the updated version:
    - Chorus: the drums orbit outside the triangle and burst one by one, denser and less often, with a telegraph.
    - Torrent of Memories: sparser whirlpools and bubbles, more frequent shotguns, and an anti-safespot ring.
    - Tears in the Rain: the lantern sweeps back and forth across the arena.
    - Life's Everlasting Bloom: centre petals come less often, and the corner leaves have a lower speed cap.
    - Falling Petals: the shotgun starts in front of Miko, so standing close isn't safe.
    - Wondrous Blossom: large flower hazards drift through the arena.
  - Miko's cursing leaves inflict Curse: you take 25% more damage.
  - Ethereal Fog punishes anyone who leaves the arena.
  - Spirits earned per phase set the loot tier (1-4). Collecting 0 spirits gives tier 3 and guarantees the Kitsune Umi encounter.
- After the dance:
  - The dancers rest by the gate and can be talked to.
  - Umi turns up at the shrine, the dock or the rice field (Leisurely mode only); higher tiers mean better odds of the shrine.
  - At the shrine, answer her question correctly to fight Kitsune Umi. Beating her raises a stone path to the Resting Grounds: a purple tree, Umi asleep beneath it, and three graves.
- Fishing:
  - At the dock, take the rod from the barrel and equip it in the ring slot, then type `ready` in chat.
  - Shooting casts a line 4 tiles out; hit the rippling puddles. Umi helps if you fall behind.
  - Your gauge grade sets the reward: rods (Intermediate, Expert, Master), white bags, and the Fishing Award at 95%+.
- Uniques:
  - From the dancers: Rain Maker, Taiko Drums (hold Space to switch between Crescendo and Adagio), Elegant Parasol (up to 4 dashes), Sage's Wakibiki, Ethereal Happi, Flowering Kimono.
  - From Kitsune Umi: Makakoyumi, Tezutsu Hanabi, Kagenohikari.
  - Several of these summon friendly spirits that slow, curse or heal and grow stronger alongside spirits of other colors.
- Not included: True Umi (it needs the Night Prince book, which this game doesn't have), Marks and Exaltations.

## Hall of Answered Prayers
An original boss-rush dungeon in the style of an early arcade shrine shooter. All bosses, names and patterns are original. Counts, speeds and timings are design values, not data from another game.

**Getting in**
- The **Wandering Shrine Maiden** roams the Marsh, Reach, Spire and Pass regions. She drops this portal about 6% of the time, and the portals to the Hall of the Waning Moon, the Hall of Twin Dreams and the Hall of Eternal Blossoms another 6% each. Each hall also has its own key at the Merchant.

**The hall**
- There are no rooms: just one compact hall.
- Ring the bell on the altar and pick a difficulty: Easy, Normal, Hard or Lunatic. Difficulty scales:
  - how often bosses fire (0.7x to 1.6x)
  - how many bullets they fire (0.7x to 1.5x)
  - the pause between stages
  - extra attack variations on Hard and Lunatic
  - the final reward: 2 to 5 items, plus stat potions on Hard and Lunatic

**Stages**
- **Stage 1: the Lantern Warden.** A gatekeeper with three forms, each with its own HP third, movement and attacks:
  - **Warden's Lantern:** drifts on its own path and fires broad fans that alternate between one wide fan and two staggered layers.
  - **Ember Acolyte:** fires two separate streams from two censers at different speeds. They sweep, aim or fall in a different combination each cycle.
  - **Bell Monk:** spawns bullets in scattered rows (never on top of you) and rings out circles with a gap aimed at you.
- **Choose a path** once the gatekeeper falls.
  - **Path of Chimes:**
    - **The Chime Tree:** a small, hard-to-hit core with five chimes, each with its own timer and pattern. At half health the chimes circle and switch patterns every volley.
    - **The Kite Imp:** random destinations, speeds and pauses, never a simple loop. It fires from wherever it is, and its first phase is the most dangerous.
    - **The Gilded Crane:** a brutal but short opening of lasers, feather streams and missiles. Then it transforms into the **Ashen Crane**, with falling fire columns, a turning cross of lasers and missile salvos.
  - **Path of Stone:**
    - **The Storm Hound:** gallops across the hall raining bolts, then stops for very fast aimed bursts. Later it adds fast lines sweeping in from the walls.
    - **The Lotus Wheel:** six rim emitters with different speeds and timers, a slow core ring, and a spin that reverses. Later it adds drifting fire pools.
    - **The Stone Komainu:** an endurance fight in three phases. The last phase is the longest: it keeps everything going, ramps up over time, and pauses briefly between cycles.
- Each boss is briefly invulnerable while it transforms, and the screen clears between phases.
- The exit portal only appears after the final stage.

**Projectile types**
- Small white bullets, large bullets, lasers, missiles and fire. Your shots can't destroy any of them.
- Every hit is lethal: any bullet, laser, missile or flame in the hall kills a fresh level-1 character in one hit, on every difficulty. Gear and levels let you survive more.

**Portal and uniques**
- **Portal:** a red torii framing a glowing veil, with paper streamers and a little bell.
- **Uniques:** four, one for each slot. They drop from the hall's bosses, and the final bag has a 15% (Easy) to 60% (Lunatic) chance of one.
  - **Purifying Gohei** (wand, scales with WIS): every 5th volley also throws a ring of 8 talismans.
  - **Sanctuary Bell** (spell, scales with WIS): casting also makes you untouchable for 1.2s.
  - **Vestment of Narrow Escapes** (leather, +6 SPD, +4 DEX, scales with VIT): every bullet you graze in a dungeon heals 6 HP.
  - **Talisman of Answered Prayers** (ring, +4 DEF, scales with DEF): once every 60s, a killing blow is refused. You keep 1 HP and are untouchable for 2s.
  - **Lasers** are telegraphed by a thin line, then hurt along the whole beam.
  - **Missiles** accelerate and home in on you, then explode in a ring.
  - **Fire** burns where it lands and can drift.

## The Putty Hollows
A dark clay cave inspired by Utah's Nutty Putty Cave, a hydrothermal cave of soft clay and chert with about 1,400 ft of chutes and body-tight crawls. The layout follows the cave's published descriptions at about 6 ft per tile, so distances and the order of sections match. The exact survey map wasn't available, so the shapes between named points are approximations. The section beyond the Slanted Room (Ed's Push) is left out on purpose.

**Getting in:** destroy a **Hot Clay Sinkhole**, a realm set piece in Cinder Flats, Ogre Bluffs and Shattered Pass. It spits mud rings and aimed clay, wakes Putty Crawlers, opens the portal when it dies, and returns later. You can also buy a key at the merchant.

**The route**
1. **Entrance Hole:** a narrow vertical squeeze down into
2. **the Big Slide:** a room tilted at 45 degrees that pushes you downhill. Its breakdown ledges give cover, and its lower end drops off (one way) into the Maze.
3. Off the Big Slide:
   - **the Birth Canal:** a squeeze running uphill to a turnaround, a dead end.
   - **the Scout Eater:** a steep round tube you slide down but can barely climb.
4. **The Maze:** looping passages with tight squeezes, and a Chert Golem in its chamber.
5. **The Aorta Crawl:** about 115 ft of body-tight crawl that ends at a hole in the ceiling of
6. **the Uterus:** the guardian's chamber. You can only drop into it.
7. **The main passage:** two tiles wide, down to **the Slanted Room** at its end, about 400 ft from the entrance.

**Hazards**
- Squeezes slow you to 45%, and tubes to 75%.
- Slopes, tubes and drops push you along their fall line, so they're close to one-way.
- The cave is dark except for your lamp, and section names appear as you enter them.

**Enemies**
- **Putty Crawlers.**
- **Cave Bats.**
- **Clay Blobs**, which split into two Clay Bits.
- **The Chert Golem.**
- **The Claymaw**, a great clay worm:
  - Phase 1: clay rings, aimed lumps, and crawlers from the walls.
  - Phase 2: it burrows (untouchable while underground) and bursts out under you.
  - Phase 3: the chamber squeezes. Clay walls close in with one gap, and hot springs erupt where you stand.

**Uniques**
- **Claymaw Fang** (dagger): every 6th hit bursts into slowing clay.
- **Caver's Headlamp** (ring): every 5s a blinding flash stuns nearby foes. In dark caves your light reaches further.

## Hall of Eternal Blossoms
The fourth shrine hall. It uses the same hall, altar bell, four difficulties and one-hit-lethal bullets as the other prayer halls. Everything is original, and counts and timings are design values. Its portal is an arch of blossoms under an open parasol, and its key bears a parasol.

A hidden **rank** runs alongside difficulty. It rises while you go unhit and drops sharply when you're hit, and higher rank adds bullets and speed.

**Stages**
1. **The Bramble Sprite:**
   - Four whims picked at random (thorn darts, seed rain, twin vines, burr rings).
   - Scattered briars, irregular fans that thicken as she weakens.
   - Bursting radial blooms.
2. **The Crimson Lake Bat**, in order:
   - explosive shots from either or both walls, which burst partway down
   - rotating formations
   - a triple side barrage
   - scattering short lasers
3. **The Checkered Gatekeeper:**
   - Floor tiles break away and fly at you.
   - A scythe homes on you, swings back to her and goes out again for the whole phase.
   - Radial bursts end each cycle.
   - In the second phase she moves around, mixes everything, and throws two scythes on Hard and Lunatic.
4. **Choose your rival:**
   - **The Starlit Witch:**
     - She opens with two attacks.
     - Then four satellites appear. While they live she takes only 20% damage, and each satellite fires on its own across five attacks: 32-way rings ×4, star rain, sweeping streams and more.
     - With the satellites gone she switches to five new attacks: an aimed chain, left and right sweeps, four fast shots and a fan.
     - She speeds up if you stop hitting her.
   - **The Orb Keeper**, six phases:
     1. winding lasers and shots that turn mid-flight
     2. bouncing yin-yang orbs with rapid and accelerating fire
     3. pinching walls with aimed shots
     4. orb processions and fans
     5. five-way volleys ×3
     6. a last rapid storm
5. **The Parasol Florist:**
   - Alternating side fans, spirals, accelerating shots and bouncing orbs.
   - Pinching walls.
   - A great laser with short lasers around it, during which she can't be hurt.
   - Finally a double fan.

**Final: The Florist in Full Bloom**, eight phases:
1. rotating gardens, spirals and falling rain
2. shots that close in from all around you
3. an untouchable ghost form with confusing shots
4. a second, real Florist (hitting either one hurts her), with a great laser and short-laser spreads
5. the ghost again, with rapid aimed fire
6. the pair again, with different spreads
7. the open parasol: ultra-fast spray, short lasers, and homing missiles you can shoot down
8. a final bloom, kept as its own configurable state

**Extra** (ring the bell again after the Final):
- **The Nameless Orb.**
- **The Younger Dream Maid:**
  - She teleports around the hall.
  - Spirals, ultra-slow shots that pile up, shots that turn 90 degrees, pinching walls with spinning stars, fast random fire, and a massive triple spiral.
- **The Elder Dream Angel:**
  - High-speed rings, 96-way rings and short radial lasers.
  - A great beam with bullet lines alongside.
  - Teleports between attacks.
  - If a phase drags on past about 40 seconds she stops playing fair and floods the hall with lasers.

**Uniques** (one per slot)
- **Gatekeeper's Returning Scythe:** every 6th volley throws a scythe that hunts the nearest foe, then swings back to you.
- **Sutra of the Two Orbs:** casting also releases two great orbs that bounce off walls.
- **Gown of the Open Parasol:** when you are hit, a parasol opens and softens blows for a few seconds (10s cooldown).
- **Ring of Four Satellites:** four satellites circle you and fire at the nearest foe.

## Boss stages
Every guardian in the three shrine halls has its own floor, painted from the shape of its danmaku. When the next guardian arrives, the floor cross-fades to its stage. The floors stay dark and low-contrast so bullets remain readable.
- **Hall of Answered Prayers:**
  - Lantern Warden: rings of lanterns.
  - Chime Tree: sound rings spreading from five chimes.
  - Kite Imp: a spiral wind field.
  - Gilded Crane: gold-leaf feather fans with drifting feathers.
  - Storm Hound: slate scarred by lightning.
  - Lotus Wheel: a slowly turning thousand-petal mandala.
  - Komainu: guarded flagstones with paw prints.
- **Hall of the Waning Moon:**
  - Brass Crawler: riveted plates marking the two laser lanes and the safe lane.
  - Hollow Armor: steel scored with crescent slashes and V and diamond inlays.
  - Votive Plaques: planks with the five plaque emblems.
  - Astronomer: a star chart with four orbiting planets.
  - Eclipse Mirror: an eclipse corona and its rotating formations.
  - Sky Leviathan: open sky and passing clouds.
- **Hall of Eternal Blossoms:**
  - Bramble Sprite: a briar-ringed lawn.
  - Crimson Lake Bat: a lake of blood with burning shores.
  - Checkered Gatekeeper: a checkerboard with missing tiles.
  - Starlit Witch: a starfield with satellite orbits.
  - Orb Keeper: a great yin-yang inlay.
  - Parasol Florist: a sunflower garden.
  - Florist in Full Bloom: a vast flower.
  - Nameless Orb: halos on dark water.
  - Younger Dream Maid: right-angle parquet.
  - Elder Dream Angel: dawn rays and a beam's scar.
- **Hall of Twin Dreams:** your field takes on the current rival's dreamscape, and the rival's window shows yours:
  - Paper-Charm Weaver: scattered paper charms.
  - Lantern Shade: drifting will-o'-wisps.
  - Star Alchemist: a starfield with shooting stars.
  - Needle Seamstress: stitched seams.
  - Bastion Knight: brickwork.
  - Wind Bard: musical staves.
  - Gear Tinker: turning gears.
  - Hourglass Sage: a clock face.
  - Starfall Scholar: falling stars over a crimson cross.

## Hall of Twin Dreams
The third shrine-maiden hall: a competitive split-field duel. All nine avatars, their bosses and attack names are original, and counts and timings are design values. Its portal is a pair of facing mirrors, one blue and one rose; its key bears the twin mirrors.

**Setup**
- Touch the twin mirror, pick a difficulty (Easy to Lunatic), then pick one of nine dream avatars.
- You face five rivals in a row. The last is always the Starfall Scholar, or the Hourglass Sage if you are the Scholar.
- You fight in your own field. Your rival plays the mirrored field, shown in a window on the left.
- Each side has 5 hearts. Hits cost more as the round goes on, and the field's danger rises too.
- Your real HP is never touched here. Losing a round ends the run with gold and no loot. Winning all five gives bags and an exit portal.

**Controls**
- Your weapon's shots break enemies. Red enemies take 1 hit, green 2, blue 3 and purple 4.
- Hold Space to charge the four-level gauge, then release:
  - Level 1: your Charge Shot.
  - Level 2 or 3: a Spell Attack sent to your rival, costing 1 or 2 gauge.
  - Level 4: summons your Boss in their field, costing 3 gauge.
- Hold a full Level 4 charge for about a second to trigger **Charge Max**, a short power-up instead.
- Q uses a bomb (3 per round). It clears your field's bullets and enemies and wounds any boss.

**Mechanics**
- **Chains:** a destroyed enemy explodes and sets off its neighbours, building a chain counter.
- **Sending bullets:** every white bullet an explosion swallows is sent to your rival's field. Coloured bullets can't be swallowed.
- **Fireballs:**
  - Every 16 white bullets you remove spawns a fireball.
  - Shoot one down near the top of the field to fire your **Extra Attack** at your rival.
  - Any fireball you destroy crosses over to their field.
- **Spell points:**
  - 51,200 spell points send an automatic Boss Attack.
  - 300,000 spell points trigger **Boss Panic**: it clears your own boss and fires a full-strength Level 3.
- **Bosses:**
  - The Boss Attack level is shared by both sides and rises with each summon, up to 16.
  - Spell level is per side and rises with each spell.
  - Level 4 with a rival boss in your field sends it straight back (**Boss Reversal**).
  - If their field already has a boss, Level 4 becomes a stronger Level 3.

**Avatars**
Each avatar has its own charge shot, Charge Max, Extra Attack, spells, boss and bomb:
- **Paper-Charm Weaver:** a piercing charm shot; her Extra Attack drops a great bell.
- **Lantern Shade:** a five-way web; bouncing phantoms; the Lantern Wraith.
- **Star Alchemist:** a column laser; a rising laser under the rival; the Imp Familiar.
- **Needle Seamstress:** an auto-aimed needle; fast aimed pendants; the Marionette.
- **Bastion Knight:** a shield bash that hits harder up close; a ring around the rival; the Siege Golem.
- **Wind Bard:** a sound blast; accelerating soul birds; the Whirling Phantoms.
- **Gear Tinker:** a slow giant gear; homing gears; the Clockwork Colossus. Her Charge Max adds orbiting gears.
- **Hourglass Sage:** a fast cutter; a wall of cut space with one gap; the Keeper of Hours.
- **Starfall Scholar:** an exploding dream orb; a crimson cross; the Legend Engine.

**Uniques** (one per slot; the chance on a win rises with difficulty)
- **Wand of Chained Dreams:** foes you kill explode. Kills from those explosions explode too, up to 5 in a chain.
- **Twin Mirror Tome:** casting turns nearby enemy bullets into your own shots, sent back the way they came. It does nothing in the shrine halls.
- **Robe of Five Hearts:** kills fill up to 5 hearts. A hit taken with a heart spends the heart instead of hurting you, heals you and fires a ring of shots.
- **Signet of the Summoned:** every 25th kill summons a phantom boss beside you that fires rings of shots.

## Hall of the Waning Moon
The second shrine hall. It uses the same hall, altar bell, four difficulties and one-hit-lethal bullets as the Hall of Answered Prayers. Everything is original, and counts and timings are design values. Its portal is a stone moonwell under a crescent, and its key bears a mirror.

**Stages**
1. **The Brass Crawler:** a walking siege engine with a fixed cycle:
   - downward fans, alternating narrow and wide
   - radial bursts that grow denser every loop
   - twin lasers from its side cannons, with a safe lane between them
2. **The Hollow Armor:** an empty suit of armour with a greatsword, in a fixed order:
   - three crescent slashes
   - V and diamond slash formations with stray shots, after a visible charge
   - a white fan, a green fan (slowing leaves), then another white fan
   - two laser volleys: outer lanes first (stay central), then centre lanes (run for the edges)
3. **The Five Votive Plaques:** five separate plaques, each with its own HP, emitter and drift. Every 6 seconds they change formation and swap jobs: straight shots, angled spreads, streams, staggered volleys and rings. Hitting the space between them does nothing.
4. **The Clockwork Astronomer:**
   - Four orbiting planets fire their own rings. While any planet survives, it takes only 12% damage.
   - Its five attacks come in random order: an aimed fire chain, a left-to-right sweep, a right-to-left sweep, four fast aimed shots, and a scattering fan.
   - Destroying every planet unleashes the Grand Alignment (lasers and rings), and the pressure rises afterwards.
5. **The Eclipse Mirror:** five attack groups. Its rotating formations stay where they were cast when it moves away.
   1. 16-way rings, then a 5-way spread; a charge down the hall, then a burst; rotating formations
   2. layered spirals; side fans with a central 3-way; a rotation it breaks away from
   3. faster side fans; four stars that bounce off the walls; denser rotations
   4. the earlier groups, powered up
   5. blue bullets; only on Hard and Lunatic

**Extra stage**
After the Mirror falls, the exit portal and loot appear, and the bell can be rung again. **The Sky Leviathan** is a flying iron airship with five phases:
1. pellet rain, an aimed spread with two flanking explosions, and pellet rings as it drops lower
2. an explosion circle with a gap, fast rings, and shifting pellet lanes
3. bouncing shells with searchlight lasers, then a messier version that follows you
4. an aimed row of explosions, and rings with four targeted blasts
5. aimed pellets with six blasts, dense capsule streams, and rings with ten timed blasts

It flashes white and explodes when it dies, so get clear.

**Lunatic**
- Each destroyed plaque or planet fires two fast shots at you.

**Uniques**

Four, one for each slot. They drop from the hall's bosses. The final bag has a 15% (Easy) to 60% (Lunatic) chance of one, and the Extra bag adds +20%.

| Item | Slot | Scales with | Effect |
|---|---|---|---|
| **Crescent Glaive** | spear | DEX | Every 4th volley adds a crescent that pierces every foe. |
| **Orrery Aegis** | shield | DEF | Raising your shield sets 4 planets circling you for 5s. They strike whatever they touch. |
| **Eclipse Robe** | robe, +5 WIS, +40 MP | WIS | A hit taken above half health makes you untouchable for 0.8s, once every 6s. |
| **Leviathan Signet** | ring | ATT | Every 10th kill drops 6 bombs around your cursor. |

## Vault
- The vault is one scrollable grid: 64 slots to start, instead of 8 chests of 8. Old saves are flattened automatically.
- The Merchant sells vault expansions of +8 slots each. The price starts at 2,500g, rises with every row, and gets the guild discount.

## Merchant tabs, Skins, Quest Chests
- **Merchant:** reorganised into tabs (Wares, Dungeon Keys, Skins, Upgrades), each with a count. The keys tab is a searchable grid of key cards. You can sell by dropping an item from any tab.
- **Skins:** the anime skins are now just "Skins", and there are five new ones:
  - **Frost Doll:** hip-length silver-white hair, straight bangs, icy eyes, a white headband with big blue bows, and a navy outfit.
  - **Crimson Officer:** long silver hair, crimson eyes, and a dark high-collared uniform with gold buttons, epaulettes and a cap.
  - **Gothic Witch:** long deep-purple hair, heavy bangs, a smug look, and a layered gothic dress with purple lacing.
  - **Noble Lady:** long light-blonde hair, and a formal gown with a lace collar and brooch.
  - **Bun Rascal:** two messy blonde buns, golden eyes, a grin, and a tan sailor uniform with a dark collar, red tie and pleated skirt.
- **Quest Board:**
  - Every quest now pays a **Quest Chest**, a consumable for a specific dungeon, instead of gold or items. Dungeon quests pay that dungeon's chest, and other quests pay one of similar difficulty.
  - Double-click it **in the Nexus** to set it down. It rattles, bursts open and drops that dungeon boss's loot at 1.5x value (one and a half times a normal boss drop), plus 1.5x the boss's dust.
  - Every dungeon's chest has its own lid shape, wood, bands and emblem.
- **Trade Post:** removed from the Nexus.
- **Enchantments:** every enchantment has its own icon, built from its family's frame, the glyph and colour of each stat it touches, arrows for conversions and tradeoffs, and a trigger ring for procs. Named unique enchantments get bespoke icons. Icons appear in tooltips and at the Enchanting Gate, where the lock is now a padlock at the far right of each row.
- **Pet Yard:** the favorite toggle is a star in the top-right corner of each pet.

## Skins at 32x32, Merchant polish, Nexus layout
- **Skins:**
  - Every skin is redrawn at 32x32 (twice the detail of the base classes) and shown at 64px.
  - Each has layered back hair, a shaded head with framing locks and its own fringe (straight-cut, heavy, messy or default), and big eyes with a lash line, iris shading, a pupil and two highlights.
  - Each also has blush, a mouth that carries the expression (smile, flat, smug or grin), a shaded outfit with sleeves and cuffs, a skirt, gown or trousers, its signature accessories, and the class weapon in hand.
- **Merchant:**
  - Item popups appear only when you hover an item's icon, not its Buy button.
  - Dungeon keys sit in two columns, so long names wrap at word breaks and there's no horizontal scroll.
  - Upgrades are full cards with an icon, a title, a description and the current slot count.
- **Sets:** the "Set: …" line under your stats is gone. Hover a set item to see its set and how many pieces you have equipped.
- **Nexus:** with the Trade Post gone, the eight stations sit evenly, four on each side of the fountain, clear of the realm avenue and the spawn point.

## Dust, the Enchanting Gate and the Hall of Heroes
- **Dust:**
  - A second currency, shown next to your gold.
  - Every dungeon boss pays out dust, more for harder dungeons: from 6 for the easiest to 46 for the hardest, doubled for The Sovereign's Keep.
  - The shrine halls pay 20, 35, 55 or 80 by difficulty, with +50% for their Extras, and the Hall of Twin Dreams pays 15 to 75.
  - Dust Bonus and Lucky Streak enchantments raise it.
  - Dungeon modifiers raise it too: every harmful mod now also adds a dust reward, and the new **Dust Storm** mod (minions have 5 to 20% more HP) pays +15 to 50% dust on its own.
- **Enchanting Gate** (a new Nexus portal, east of the fountain):
  - Pick any enchanted item you're wearing or carrying, and reroll its enchantments for dust. The price is 20, 40, 80 or 150 by rarity.
  - Lock the enchantments you want to keep, and rerolls leave them alone. Each lock raises the price by 60%, and at least one enchantment must stay unlocked.
  - Rerolled items keep their enchantment list in the item id, so it survives saves and trades.
- **Hall of Heroes** (a new Nexus station, west of the fountain):
  - Switch to another character.
  - Create a new one (class unlocks and slot limits are the same as on the character screen).
  - Delete one, though never the character you're playing.
- **Favorite pet:** star a pet in the Pet Yard, and every new character starts with it following them.
- **Starting potions:** new characters start with their free health and mana potions in the quick-use belt (V and B), not in the inventory.
- **Loot bags** never sit on a portal; any bag within reach of one slides to the side.
- **Tooltips:**
  - An item's enchantments have their own section below its unique effect.
  - Numbers in the UI are rounded to two decimals.
- **Scrollbars:** styled to match the UI (thin dark track, violet thumb that glows ember on hover).
- **Shrine hall damage:** the four shrine halls hit a little softer, and difficulty now scales damage (Easy ×0.8, Normal ×1, Hard ×1.15, Lunatic ×1.3). A plain hall shot does about 160 on Normal: about five hits on a maxed character, and still enough to kill a fresh level-1 one.

## Keys, Wardrobe and anime skins
- **Dungeon keys:**
  - The Merchant always sells a key for every dungeon except the realm's final fortress. Prices go up with the dungeon's difficulty, and the guild discount applies.
  - Each key has its own emblem in the dungeon's colours: a skull for the Hollow Crypt, a hexagon for the Sunken Hive, an anchor for the Pirate Cave, a crescent moon for the Moonlight Village, and so on.
  - Double-click a key in the Realm or the Nexus to open that dungeon's portal at your feet. It rolls its grade and mods with the normal odds: 47.5% no grade, D 17.5%, C 15%, B 12.5%, A 5%, S 2.5%.
  - Keys don't work inside dungeons or while you have Drought.
  - A dungeon opened from the Nexus exits back to the Nexus.
- **Wardrobe:** a new Nexus station. Wear any skin your account owns: the default look, fame dyes, or anime skins.
- **Anime skins:** the Merchant sells 8 original chibi-style skins for gold, from 6,000 to 10,000g: Sakura Schoolgirl, Crimson Ronin, Starlight Magical Girl, Shrine Maiden, Ace Pilot, Idol Star, Night Ninja and Fox Spirit. Each redraws your character with big eyes, styled hair and an outfit, and keeps a small version of your class weapon. Skins belong to your account.

## Hitbox
Your real hitbox is the small red dot at your character's center (it is always drawn on top), so you can weave through gaps narrower than your sprite.

## Dungeons are a bullet hell
Inside every dungeon, the game plays like Touhou. Positioning and micro-dodging are what keep you alive. The realm is unchanged.
- **Pin-point hitbox:** bullets only hit the red dot (0.12 tiles, versus 0.2 in the realm). You can slip between bullets that look like they overlap your sprite.
- **Deadlier shots:** every enemy bullet in a dungeon deals 1.6x damage.
- **Denser patterns:**
  - Boss and keeper moves:
    - Rings have 50% more bullets, and their safe gaps grow with them.
    - Spirals gain an arm and fire faster.
    - Walls are packed tighter, and every volley repeats once more.
    - Rain, streams and shotguns are thicker.
    - Bullets are about 12% slower so the lanes stay readable.
  - Minions:
    - Single aimed shots become 3-way fans, and multi-shot fans nearly double.
    - Rings get 60% more bullets, and spirals gain an arm.
- **Graze:** a bullet that brushes past within about 0.6 tiles without hitting refunds 1.5 MP. Your graze count pops up every 25 grazes.


## Unique (white bag) items
Every one of the 49 unique items has its own mechanic, implemented in `src/game/uniques.js` on top of a shared hook system (onFirePre, onFire, onHit, onKill, onHurt, onDamaged, onLethal, onAbility, tick) and a toolkit (damage over time, chains, zones, explosions, beams, buffs). Examples: Hexmother's Eye stacks a poison on every hit and its ability curses, blasts and consumes the stacks (scaling with max MP and WIS); Emberheart's flames spread when a burning enemy dies; Oathblade ramps damage on one target; Soulwell stores souls from kills and bursts; Siege Bow lobs explosive shells; Sunspire fires a piercing beam every seventh volley; armor and rings add things like parries, rebirth, fortify, bloom and kill surges. Unique bags have a tall light pillar, orbiting sparkles, a pulsing ground ring and rising motes; the drop flashes the screen, shakes the camera, plays a fanfare and shows a toast with the item; an arrow at the screen edge points to an off-screen white bag, it blinks on the minimap, lasts 4 minutes, and picking the item up sets off its own burst. Unique items shimmer in their slots.

Every unique (except Hexmother's Eye, which has its own MP/WIS rules) scales with one stat from the first point, with no upper limit: VIT for Emberheart and life items, WIS for staffs, tomes and focus rings, DEX for bows and spears, ATT for heavy weapons, SPD for cloaks and evasion, DEF for shields and plate. Each item's text shows the growth inline, for example "Cinder Seeds: Arrows set the target burning for 3s, dealing 36 (+0.9 per VIT) damage/s. A burning enemy that dies spreads the flames to foes within 3 (+0.05 per VIT) tiles." Per-point rates live in `PER` in `src/game/uniques.js`. Tooltips show each scaled value for your current stats (highlighted), followed by its per-point growth. Unique items can roll enchantments like other gear, at the same odds. Status effects show as icons in the HUD (hover for what they do) and above your head; debuff icons match the bullets that inflict them. Every potion has its own bottle (heart flask for Life, starry flask for Mana, horned flask for Attack, square flask for Defense, winged vial for Speed, slanted vial for Dexterity, jug for Vitality, decanter for Wisdom). Enemy shots that inflict a status have their own shape and colour (snowflake slows, bubbles sicken, star dazes, crossed ring silences, teardrop bleeds, swirl confuses, bolt paralyzes, down-arrow weakens). Item tooltips are laid out in sections: name and type, a stat grid, bonus chips, a block per named effect, and a footer with scaling stat, enchant slots and set.

**Scaling (rebalanced):** per-point rates are much lower than before. At a maxed stat plus gear (about 85 ATT/DEX, 65 WIS, 60 SPD, 55 VIT or 45 DEF), an item is roughly 1.4x to 1.45x stronger than its base. Radii grow about 1.5 tiles, durations about 1.5s, chances about 9%, and cooldowns drop about 6s. The old rates more than doubled many items at max.

**Bramble Bow:**
- Fires at a fixed 135% rate, because DEX already speeds up every bow.
- Deals 26-38 damage per thorn, and only its damage scales with DEX.

## Items, bags and dungeons
- Enchantments: dropped gear can be Unslotted, Uncommon (1 slot), Rare (2), Legendary (3) or Divine (4). Small squares at the bottom right of a slot show the rarity: one green, two blue, three purple, four gold.
  - **Rolling:**
    - Each slot rolls one enchantment the item is eligible for, at level I-IV. Uncommon rolls I-II, Rare and Legendary II-III, and Divine III-IV.
    - Enchantments with incompatible labels never roll together. For example, an item has at most one single-stat and one dual-stat enchantment, one reward bonus, one damage or fire-rate modifier, and one proc per stat.
    - Legendary and Divine slots have a small chance of a named unique enchantment, at most one per item.
    - The full table is in `src/game/enchants.js`. Items that already had enchantments re-roll them under the new table from their stored seed.
  - **Stats:**
    - Flat, dual and tradeoff enchantments add or remove stats directly.
    - Relative and conversion enchantments add a percentage of your gear's bonus to a stat. "Bonus" means the total that your equipped items give, not your base stats.
  - **Rewards:** Loot, XP and Dust bonuses. This game has no dust, so Dust gives extra gold.
  - **Weapon:** damage, fire rate, their tradeoffs, projectile lifetime, projectile speed, and on-shoot procs (3% chance).
  - **Ability:**
    - MP cost reduction and stat mod multiplier (ability power).
    - Mana regeneration.
    - On-ability procs (30% chance).
    - The Summon Power tradeoff rolls on robes only (there are no maces). It makes summons hit harder at the cost of ability power.
  - **Armor:**
    - Life regeneration.
    - Damage resistance.
    - On-hit procs (hits of at least 20 damage): stat boosts, heals, Berserk, Armored, Damaging (+25% weapon damage), Energized and Healing, plus a retaliation shot.
  - **Regeneration** is doubled when you haven't shot, cast or been hit for 4 seconds.
  - **Named uniques:** Shaitan's Might, Sandstone Resilience, Pirate's Expertise, Mermaid Magic, Vampiric Lifeforce, Stheno's Swiftness, Crystalline Vigor, Avalon's Intellect, Jester's Trick, Flurry of Blows, Overwhelming Strikes, Unholy Spirits (spirits that hunt nearby foes), Lucky Streak, Ascension of Geb, Nut and Bes, Augment: Overload and Overdrive, Arcane Battery, Candy-Coated, Freezing Regeneration, Frost Barrier, Permafrost Magic, Snow Golems (a golem that follows you and slows what it hits), Eternal Restoration and Razor Shards.
  - Tooltips list every enchantment with its level and effect.
- Loot bags are coloured by what they hold, lowest to highest priority: brown (health/mana potions, and anything you drop yourself), pink (tiered equipment), a woven pet basket (eggs), blue (stat potions), white (uniques). Monster bags that land close together fold into the higher-priority one; bags you drop are never merged; item drop rates are much lower; bags can be dropped anywhere, including the Nexus.
- Potion belt: two slots under the inventory (V health, B mana) stack up to 10 each; potions picked up or bought go there first.
- Dungeon portals expire (120s, with a countdown and a fade warning). 47.5% of portals have no grade; the rest roll a grade: D 17.5% (1 mod, tier I), C 15% (1 mod, tier II), B 12.5% (2 mods, tiers II-III, at most one friendly), A 5% (3 mods, tiers III-IV, no friendly mods), S 2.5% (4 mods, tier IV, no friendly mods). Graded portals glow in the grade colour (D green, C blue, B purple, A yellow, S red) with a light column and rising sparks. There are 40 mod families with tiers I-IV (Feeble/Tough/Tame/Ferocious/Weak/Healthy/Glass/Elite/Stone/Resilient Minions and Boss, Anemia, Vigorous, Unprepared, Survivor, Lethal, Exposed, Frenzied, Drained, Energetic, Sluggish, Speedy, Armored, Clumsy, Dexterous, Weak, Strengthened, Foolish, Wise, Apathetic, Lively), each with its XP and loot bonus; two mods never touch the same thing. Minion mods affect ordinary monsters, boss mods affect bosses and keepers. Standing on a portal shows its grade and every mod at the bottom of the side column before you enter (a scrollable card floating just left of the side column, so the minimap and region name never move); inside, the mod chip on the minimap lists them (friendly mods in green). Once a dungeon's boss falls, the portal that led there is destroyed. Bosses no longer announce their phases.
- The realm and its score persist while you visit the Nexus or dungeons, and only close when the Sovereign's Keep opens; all beacons start unlocked; inventory starts at 8 slots and two backpacks add 8 and 4 (20 in all); the loot bag view appears under the inventory only while you stand on a bag; full bags that land on each other are pushed apart.

## Classes

There are 20 classes, all unlocked from the start. Retired classes load as their nearest successor: Berserker → Warrior, Warden → Samurai, Templar → Knight, Cleric → Priest, Shade → Rogue, Hexer → Necromancer, Ranger → Archer. Axes turn into swords, spears into katanas, war runes into helms and orbs into staves (Soulwell and Icicle are staves now). A Pyromancer's equipped spell becomes a core of the same tier. Gear the new class can't wear moves to the inventory (or the vault), and the empty slot gets that class's starting item.

| Class | Weapon | Ability | Armor | Passive |
|---|---|---|---|---|
| Pyromancer | Staff | Core | Robe | Shots ignite |
| Rogue | Dagger | Cloak | Leather | +25% damage to foes above 90% HP |
| Archer | Bow | Quiver | Leather | +1 pierce |
| Wizard | Staff | Spell | Robe | Abilities cost 15% less |
| Warrior | Sword | Helmet | Heavy | Kills grant Speedy |
| Priest | Wand | Tome | Robe | +1.5 MP/s |
| Knight | Sword | Shield | Heavy | Immune to Stunned and Dazed |
| Paladin | Sword | Seal | Heavy | +3 ATT, +3 WIS |
| Assassin | Dagger | Poison | Leather | Shots poison (20% over 2s) |
| Necromancer | Staff | Skull | Robe | Kills restore 3 MP |
| Huntress | Bow | Trap | Leather | 10% of hits slow |
| Mystic | Staff | Orb | Robe | Immune to Paralyzed and Slowed |
| Trickster | Dagger | Prism | Leather | Ability grants Speedy |
| Sorcerer | Wand | Scepter | Robe | 10% of hits arc |
| Ninja | Katana | Star | Leather | +5 SPD |
| Samurai | Katana | Wakizashi | Heavy | +2 DEF/ATT above half HP |
| Bard | Bow | Lute | Robe | 15% free abilities |
| Summoner | Wand | Mace | Robe | Spirits last 50% longer |
| Kensei | Katana | Sheath | Heavy | First volley after a pause deals double |
| Druid | Wand | Sigil | Leather | +3 HP/s while standing still |

New abilities (code in `src/game/classes.js`):

- **Core** (Pyromancer): a molten core that bursts on the first foe it meets (or at the cursor) and leaves the ground burning.

- **Helmet**: Berserk and Speedy.
- **Seal**: Damaging, Healing and a heal.
- **Poison**: a lobbed flask that poisons the splash.
- **Trap**: arms, then bursts near a foe; damages and slows.
- **Orb**: stasis plus curse.
- **Prism**: blink, leaving an exploding decoy. Recasting bursts the old decoy.
- **Scepter**: chain lightning.
- **Star**: a piercing fan.
- **Wakizashi**: an arc of cuts plus Armored.
- **Lute**: Inspired, Healing and a ring of notes.
- **Mace**: spirits that fight.
- **Sheath**: an untouchable dash that cuts.
- **Sigil**: a grove that heals you and entangles foes.

The katana (tiers 0-6) fires a piercing, waving slash. Every ability family has tiers 0-5 and its own icon; the gem on the icon shows the tier.

A third of weapon and ability drops are your own class's.

There are 16 new uniques, each scaling with one stat:

| Unique | Slot | Source | Effect |
|---|---|---|---|
| Thousand Cuts | Katana | Ironbound Citadel | 8 cuts slice a foe apart |
| Gale Splitter | Katana | Frostbitten Vault | Echo volleys |
| Helm of the Unbroken | Helmet | Abyss of Echoes | Berserk ignores slows and stuns; kills extend it |
| Seal of the Dawn | Seal | Drowned Sanctum | Pillars of light on 3 foes |
| Widow's Vial | Poison | Rotting Mire | Poisoned foes burst into more poison |
| Bramble Snare | Trap | Sunken Hive | Thorn burst that roots |
| Orb of the Still Point | Orb | Gloamwood Hollow | Stasis erases bullets (not in the shrine halls) |
| Kaleidoscope Prism | Prism | Lanternlight Fair | Decoy bursts into 16 shards |
| Stormlord's Scepter | Scepter | Wailing Gaol | A second chain and curses |
| Vortex Star | Star | Drowned Sanctum | A returning star that restores MP |
| Last-Light Wakizashi | Wakizashi | Ironbound Citadel | Triple damage to wounded foes, healing per cut |
| Lute of Falling Stars | Lute | Lanternlight Fair | Stars fall around the cursor |
| Mace of the Host | Mace | Hollow Crypt | An extra spirit; spirits burst |
| Sheath of the Severed Sky | Sheath | Abyss of Echoes | The dash path splits a moment later |
| Heartwood Sigil | Sigil | Gloamwood Hollow | Healing blossoms in the grove |
| Heart of the Nova | Core | Cinder Forge | Hold Space to stoke the core (up to 2.5x damage, twice the blast); a full stoke splits into 6 exploding embers |

The Codex lists each dungeon with what opens it (set pieces, realm events, enemies), what lives inside and its uniques; tabs stay for future sections. Enchantment rows show their icon left of the name with the text aligned under the name.

The character screen now opens straight on the character list; the Fame shop and its tabs are gone. Character slots (gold, up to 12) are sold under Merchant > Upgrades. Dyes are sold under Merchant > Skins. Skins and dyes are worn at the Wardrobe. Switching heroes in the Hall of Heroes keeps your spot. In the Codex, monsters that can rarely open a dungeon are shown as pictures. The Mystic's ability family is `orb` (old `mysticorb` items convert). Hovering a character, on the character screen or in the Hall of Heroes, shows its stats, gear and passive. Hovering a class shows its overview.

## The Hadal Trench

A dungeon inspired by the deepest ocean trench on Earth (`src/game/trench.js`). It is one long chasm, 240 tiles deep, and you descend through the ocean's depth zones:

| Zone | What's there |
|---|---|
| Sunlit Shelf | Bright reef, coral and kelp. Reef darts, glass jellies (their stinging rings slow you). |
| Twilight Zone | The light fades. Hatchetfish, siphon chains. Side currents push you along. |
| Midnight Zone | Real darkness; only glowing creatures are lit. Anglerkin (lure lights), gulper eels (lunges). Two grottos off the chasm. |
| Abyssal Plain | A wide silt plain under falling marine snow. Giant isopods (curl up armoured), tripod fish (aimed snipes), the **Colossal Bathysquid** (tentacle spirals and slowing ink clouds). |
| Hadal Zone | The trench floor: hydrothermal vents erupt in scalding plumes. Hadal snailfish, vent crabs. |

**Pressure:** below the twilight zone, pressure builds (faster the deeper you go, up to 10 stacks). Each stack slows you 3% and makes hits hurt 3% more. A gauge shows it at the top of the screen. Rising bubble columns along the way bleed pressure off.

**The Lanternmaw**, a colossal anglerfish, waits in the deepest pit. It has three phases:
1. Its swaying lure sprays wavering lights; it fires rings and dashes across the pit.
2. The vents roar under your feet while it spins double spirals.
3. Snailfish swarm the pit while it fires triple spirals and aimed fans.

**How to get in:** the Abyssal Rift, a new realm set piece on the Pearl Coast, Gull Cliffs and Whispering Marsh, always opens the trench when destroyed. It respawns after 5 minutes.

**Uniques** (one for each slot):

| Unique | Slot | Effect |
|---|---|---|
| Abyssal Harpoon | Bow | A slow, heavy harpoon. Hits drag ordinary foes toward you; every 3rd hit on one foe sets off a pressure burst. |
| Pearl of the Hadal Deep | Orb (Mystic) | The stasis field implodes a moment later, dragging foes to its centre. It hits harder for each foe caught. |
| Abyssal Diving Suit | Leather armor | Immune to Pressure. A bubble shield regrows, blocks a hit and bursts into bubbles. |
| Anglerlight Ring | Ring | A lure floats beside you. It widens your light in the trench and zaps and curses the nearest foe. |

## Treasure rooms

About one dungeon run in twenty (5%) has a treasure room (`src/game/treasure.js`).

- **Where it is:** half the time it is an ordinary side room, cleared out and filled. Otherwise it is dug into the rock beside a room and hidden behind a cracked wall. Shoot the crack three times to break it open.
- **What is inside:**
  - **The Gilded Mimic** (half of all treasure rooms): a chest that wakes as you come near. It lunges, chomps and sprays coins. Its HP is set by the dungeon's tier. It drops the dungeon boss's loot table, gold, and (45%) one of its own uniques:
    - **Mimic's Fang** (dagger): gold from hits and a chomp every 10th hit.
    - **Hoardkeeper's Plate** (heavy armor): DEF from the gold you carry.
    - **Lucky Coin** (ring): a chance to shrug off a hit and fling the coin at the nearest foe.
  - **A hoard:** coin piles to scoop up, and a chest of boss loot.
  - **A picnic:** the cake fully heals you.
  - **A party:** harmless party slimes that pop into confetti and gold, under a disco ball.
- **Codex:** the Codex has a Treasure rooms card.

The Ranger is retired; old Rangers load as Archers (same gear).

## Readability

- **Camera rotation:** only floors and walls turn. Decorations, trees and boulders, portals, bags, characters and enemies all stay upright.
- **Blocked tiles:** every tile you can't walk through (walls, boulders, trees, set-piece walls) is shaded a little darker, in the realm and in dungeons alike.
- **Status icons:** buffs float above your head too, above any debuffs.
- **Quest arrow:** hovering the yellow arrow at the screen edge shows a picture of the monster it points at.
- **Unique counts:** counts in unique effects (foes struck, bolts, stars, blossoms and so on) grow with the unique's stat. They use a new `{k:N}` token that reads "N (+1 per X stat)".

## Enemy HP

Enemy HP is set from a model of the player's damage at the point in the game where each enemy is met. The model averages the six weapon families at that tier, ATT and DEX growing from 12 to 75, the enemy's DEF, and about 15% extra from abilities. Progress runs from 0.4 on the beach to 6 in the shrine halls, and a dungeon counts at its loot tier. Targets are seconds of steady fire from one player:

| Role | Target |
|---|---|
| Realm and dungeon monsters | 0.8s (tier 0) up to 3s (tier 6) |
| Region wards | 7s |
| Realm events | nest 8s, wagon 10s, crystal 5s, obelisk 30s |
| Dungeon heavies | 7s |
| Dungeon minis | 12s |
| Keepers (dungeon gatekeepers) | 10s |
| Set-piece guardians | 20s |
| Alluring Blossom and Sinkhole | 25-30s |
| Region bosses | 35s |
| Dungeon bosses | 40s |
| Realm bosses | 45s |
| The Sovereign | 80s |
| Shrine-hall bosses | 10s per spell phase |

Real fights run longer, because you also dodge. The village dancers and the Ethereal Shrine keep their scripted HP. The model and its targets live in `tools/balance.mjs` (run `node tools/balance.mjs print` to see every enemy's old and new HP); the results are written straight into each enemy's `hp`.

## Realm set pieces

Each realm region hosts set pieces, at most one of each kind. When a realm is made, every set piece gets a building at a random open spot inside its region: its own floor, walls with doorways, and decor. The building lasts as long as the realm. Its guardian respawns at the same spot some minutes after it falls. Set pieces open their dungeon far more often than ordinary monsters.

| Set piece | Regions | Guardian | Dungeon | Portal chance |
|---|---|---|---|---|
| Moonlit Garden | (blossom regions) | Alluring Blossom | Village | always |
| Clay Pit | (sinkhole regions) | Sinkhole | Putty Hollows | always |
| Ruined Chapel | orchard, marsh, thicket | Grave Warden | Crypt | 60% |
| Beached Wreck | coast, cliffs | Wreck Captain | Pirate Cove | 60% |
| Frozen Shrine | pass, spire | Rime Sentinel | Frost | 60% |
| Abandoned Forge | flats, magma | Slag Smith | Forge | 60% |
| Hive Mound | meadow, warrens | Swarm Queen | Hive | 60% |
| Gallows Yard | reach, throne | Gallows Ghost | Gaol | 60% |

Guardians stay near their house and add a signature attack to their shots: grave-light rings and wraiths, cannon broadsides, slowing frost rings, molten splashes, imp swarms, and weakening chains. Code: `src/game/setpieces.js`. Tiles 7 and 8 are set-piece floor and wall.

## Art
All art is procedural and original. Every dungeon has its own portal gate, and every unique item has a bespoke icon (its own silhouette plus a motif from where it drops). The codex is picture-based: portals, the monsters that drop them, keepers, bosses and unique drops, with names on hover. Sprites are painted into a small colour grid, then an automatic pass adds top-left lighting, bottom-right shading and coloured outlines before rendering at an integer scale (16px art at 3x). Monsters are built from archetype painters (blobs, beasts, flyers, humanoids, golems, wraiths, drakes, plants, totems, crystals and more), the eight classes have walk cycles and class-specific gear, terrain has hand-tuned textures (grass tufts, sand ripples, cracked rock, animated water with shore foam, brick walls with shadows), and projectiles glow. Enemies squash and bounce, face the player, and flash on hit; bosses have an aura; screen vignette and dungeon torchlight add atmosphere.

## Water
Water is walkable but slows you to 70% speed. This is a plain speed penalty, not the Slowed status.

## Animation

- Sprites have crisp dark outlines.
- Enemies have two-frame walk, flap or idle cycles. They pop in when spawning and squash as they fire.
- On death, enemies flash white, swell and fade.
- Health bars show a trailing damage chip. Damage numbers are outlined and pop in.
- The player breathes while idle, leans while walking, and recoils with a muzzle flash on each shot.
- Pets squash and stretch as they hop.
- Shots leave a motion trail.

## Status effects
In the realm only encounters (bosses, set pieces, wards, events and their minions) inflict negative status effects; ordinary roaming monsters don't. Dungeon monsters still do.

## Spawning
Every region has its own tile set (pink coral sand on the Pearl Coast, chalk cliffs, fruit-tree orchard grass, burrowed dirt in the Goblin Warrens, autumn meadow, glowing cinder flats, boggy marsh with reeds, clay bluffs, violet thicket, mossy flagstones and ruined pillars at Gorgon's Reach, snowy pass, crystal slate at Stormspire, bone-dusted ash at the Ashen Throne, lava-veined basalt, and the godlands crater), so borders are visible on the ground. Region sizes change with every new realm: each region gets a random size bias and organic noise borders, regions too small for their ring are grown until they comfortably hold spawns and set pieces, stray fragments are merged so each region is one connected piece, and the boss and wards sit at the region's deepest point. Each beacon sits well inside its own region, and winding packed-earth roads link every beacon (a spanning network plus a few loops); walking on a road makes you 30% faster (a terrain bonus that stacks with the Speedy buff). Each beacon's safe plaza is paved in its region's own style (shell slabs on the coast, mossy brick in the orchard, boardwalk planks in the marsh and warrens, ice tiles in the pass, obsidian with lava seams in the magma fields, and so on). Realm water is shallow and can be waded (shots fly over it, and nothing spawns in it). Every beacon has its own monument (a coral spire on the coast, a lighthouse on the cliffs, a fruit tree in the orchard, a lava pillar in the magma fields, and so on), drawn in the world and on the world map. Hover a beacon on the map (T) for a picture card: the boss with its health or rise timer, the four wards (fallen ones greyed), the region's monsters and its set pieces.

Every realm beacon stands on a paved safe plaza: nothing spawns there and idle monsters turn back at its edge. Ambient realm monsters respawn well outside your view and never on ground you fought over in the last two minutes; region wards keep a small fixed guard instead of a constant trickle of minions.

## Performance
- Terrain is baked into 8x8-tile chunk canvases (LRU-capped, freed on area change) so a frame draws about 20 images instead of about 1500 tiles. Water and its shore foam are baked into chunks too, with a second copy of each water chunk for the animation frame, so watery areas cost one image per chunk. That cuts dungeon draw calls from about 950 to about 140 per frame. The chunk cache is sized to the view plus a small margin.
- The game draws at most 60 frames per second, so 120 and 144 Hz screens don't render and simulate twice as often.
- Body shadows are one cached image instead of a path fill each.
- Player stats are cached and recomputed only when equipment or base stats change (checked without allocating).
- Collision uses squared distances and a spatial grid built only from nearby enemies; enemies far outside the view are frozen; boss-sighting scans, the minimap redraw (about 14 fps) and the React HUD (8 Hz) are throttled.
- Projectile glows are drawn in one batched additive pass; sprite lookups on hot paths are allocation-free; particles and floating text are capped; the vignette is a CSS overlay instead of a per-frame canvas gradient; the main canvas uses `alpha: false`.
- React inventory slots are memoised and only re-render when their item changes.
Projectiles, particles, floating text and enemies are pooled (free lists, in-place sweeps), shot-vs-enemy collision uses a spatial grid, and `/perf` in chat prints pool statistics.

## What's in it
- 8 classes, each with its own weapon family, ability type and armor type
- 7 weapon/armor tiers, 6 ability tiers, 8 ring types
- Realm with 5 difficulty rings (shore to godlands), roaming monsters, 3 roaming bosses that respawn
- 4 procedural dungeons (portals drop from bosses and rare kills), each with a multi-phase boss
- Nexus: a round plaza ringed by a moat, the stations standing in a circle around a central fountain; a bridge leads north up a canal avenue straight to the Realm Portal. Returning to the Nexus no longer refills you; stand in or beside the central fountain to heal and restore mana. The water is shallow everywhere, so you can wade through the moat and the fountain
- Nexus hub with Vault (8 chests), Pet Yard (eggs, hatching, feeding, 30 levels) and Realm portal
- Pets follow your path about a tile and a half behind you, steering smoothly (they accelerate, glide and settle, hop as they run and face the way they move), and settle just under a tile behind you when you stop.. Nine abilities (Heal, Magic Heal, Attack Close, Attack Mid, Attack Far, Electric, Savage, Rising Fury, Decoy), each stronger and more frequent with pet level (the Pet Yard shows the current numbers). Older saves map Mend, Spring, Bite and Static onto Heal, Magic Heal, Attack Mid and Electric
- Stat potions, max-stat tracking, level 20 cap, permadeath, fame and graveyard
- Gold, Merchant (buy/sell, stock refreshes each Nexus visit), Trade Post (gear-for-gear NPC offers)
- Quest Board (kill / boss / dungeon / gold quests) plus a realm quest-target arrow with bonus loot
- Guild Hall: single-player guild with ranks from account fame (XP, gold and shop-discount perks); members chat
- Chat window with slash commands
- 15 unique items, each with a special effect (burn, chain lightning, lifesteal, slow, splash, execute, thorns, dodge, phoenix revive, ...)
- Realm events: raiders with a captain, fleeing Loot Imp, blessing shrines; killing the Mad Warlord collapses the realm
- 8 negative status effects from enemy shots (slowed, weak, sick, dazed, quiet, bleeding, confused, paralyzed); tomes cleanse them
- Armor-piercing and wavy enemy projectiles
- Regions: the realm is split into 15 named regions (2 coastal, 3 lowland, 5 midland, 4 highland, 1 godlands crater). Each has its own beacon, monster pool, themed set pieces, four wards and a boss that rises once enough monsters have been killed in the region (20 kills in the coastal ring up to 44 in the godlands; the world map's hover card shows the meter, and a message warns at 75%). Break the wards before it rises to weaken it; leave them and it spawns empowered. Living wards also shield the boss during the fight
- Realm score: killing wards, nests, camps, set pieces and especially region bosses fills a score meter. At 100% the realm collapses and you are pulled into The Sovereign's Keep to fight the three-phase Ashen Sovereign (shielded by four pillars until they fall). Victory counts as a cleared realm and drops a keep-exclusive unique set
- Set pieces tied to regions: Monster Nests (spawn the region's monsters until destroyed), War Camps (guards plus a captain with loot), Sentinel Obelisks and Fey Rings in specific regions
- Teleport beacons: one per region plus a landing beacon. Discover by walking near, then click on the world map to teleport (12s cooldown). The map shows region borders, tints and names regions you have entered
- Lanternlight Fair: a night-festival dungeon (the Moonlit Jester, a three-phase boss; lanterns and stalls light the rooms; stray fireworks fall). Its portal drops from the Festival Wagon set piece (found in the Ember Meadow and Ogre Bluffs) and from the roaming Gilded Ringmaster event boss that rolls into the realm every few minutes. Five exclusive uniques (48 in total)
- 10 dungeons (new: Ironbound Citadel, Frostbitten Vault), 38 uniques, class passives. Earlier: 8 dungeons, each with its own boss, mobs, hazards and exclusive unique item set (28 uniques total). New: Wailing Gaol (spike traps, ghosts) and Gloamwood Hollow (bogs, sprite swarms)
- Dungeon features: healing shrine room, guarded treasure bag, spike and bog traps
- Realm set pieces: Sentinel Obelisk (invulnerable until its 4 crystals fall; drops realm uniques) and Fey Ring (elder guard, drops a Gloamwood portal). Wraiths sometimes open a Gaol portal
- Set bonuses for equipping 2, 3 or 4 items from the same source; Codex panel (C) tracks discovered uniques
- New item effects: crits, piercing-all, mana on hit, death nova, echo stun, low-health bulwark, regeneration, haste
- Backpack (8 extra slots, bought with gold), 6 dungeons (added Cinder Forge and Rotting Mire)
- Class unlocks (reach level 5 with another class), Fame shop (extra character slots, dyes), star rank
- Procedural sound effects (M to mute)
- Free camera rotation, minimap, status effects, HUD, character select

## Layout
- `src/game/data.js` classes, items, enemies, zones, dungeons, pets
- `src/game/engine.js` maps, AI, combat, loot, pets, rendering
- `src/game/sprites.js` procedural pixel art
- `src/components/` React UI, `src/styles/main.scss`

## Command Cornea, Vigor and Twilight Gemstone
- Right click no longer slows you down (focus mode is gone).
- **Command Cornea** (orb, Gloamwood Hollow): 200 MP, +5 DEF, +10 WIS. Runs the Hex mechanic: hits stack Hex (up to 100) that poisons each second; the ability blasts, poisons, curses and consumes 25 Hex per foe for a burst. All numbers scale with MP over 300 and WIS over 50 as specified.
- **Vigor** (staff, Lanternlight Fair): 80 to 100 damage bolts that start at speed 21 and slow by 28/s to 7 over 0.5s (about 7 tiles), weaving sideways. Volleys alternate between 1 bolt (amplitude 0.2, 105% rate of fire) and 2 mirrored bolts (amplitude 0.5, 80% rate of fire). Each volley has a 5% chance to release a Festival Spirit (up to 3) that circles you, zaps the nearest foe for 250 every 1.6s and explodes for 250 within 3 tiles after 8s.
- **Twilight Gemstone** (ring, Gloamwood Hollow): +110 MP, +8 DEF, +5 SPD, +5 WIS; your ability costs 20% less MP.

## Seal of Blasphemous Prayer, E.Y.E. and Sukuna's Finger
- **Seal of Blasphemous Prayer** (seal, Abyss of Echoes): 120 MP, 5s cooldown, +4 SPD. Grants Healing and Damaging for 5s (+0.1s per WIS over 50) and makes you Invulnerable (no damage at all) for 2.2s. In single player the "party" is you; the range (5 +0.1 per WIS over 50 tiles) shows as the ring.
- **E.Y.E.** (ring, Drowned Sanctum): +75 HP, +75 MP, +6 VIT, +6 DEF. When you are hit it fires a psychic bolt (300 to 400 damage) at the nearest foe: 17 tiles/s, slowing at 9/s after 0.1s to a minimum of 10, reaching 10.35 tiles. At most one bolt every 0.15s.
- **Sukuna's Finger** (scepter, Hollow Crypt): 150 MP, 14s cooldown. Domain Expansion, Malevolent Shrine: the screen closes in with a title card, a shrine rises behind you and a red domain (radius 9 tiles, grows with WIS) opens where you stood. For 4s every foe inside takes 10 slashes a second for 60 damage each (ATT and WIS scaled, ignoring DEF), and any non-boss under 12% HP turns to dust. Code in `src/game/domain.js`.
- New status: Invulnerable (shield icon), plus a proper icon for Damaging.

## Item sources and Keena's Hairpin
- Items inspired by something else now show a "Source: ..." line at the bottom of their tooltip (field `source` on the unique). Sukuna's Finger says Jujutsu Kaisen, the Realm of the Mad God items say so, and Keena's Hairpin says Demon King Daimao. Original items show nothing.
- **Keena's Hairpin** (ring, Forest Maze): +60 HP, +6 DEF, +4 SPD. Startled: getting hit sets off an explosion (150, ATT and SPD scaled, 3 tiles) and turns you invisible for 2.5s; once every 6s. Its icon is a white dove with raised wings on a hair ring.

## The Gospel
- **The Gospel** (priest tome, Abyss of Echoes; Source: Re: Zero). Casting still heals as a normal tome, and also sends out shadow hands: dark arms with a glowing magenta edge burst from behind you, stretch toward your cursor, grab the foes there, hold on and pull back. Code in `src/game/gospel.js`.
- Everything scales with WIS: number of hands (6 base), how far they reach (9 tiles), the grab area (2.5 tiles), damage per hand (110, also ATT) and how long they hold a foe (0.6s; bosses are not held).

## Secure Contain Protect (and two fixes)
- **Enemies give up the chase**: a monster that loses sight of you for 2.5s while you are far enough away (12+ tiles, or 18 for bosses) stops following you.
- **Arrival safety**: entering the realm (including coming back from a dungeon) makes you Invulnerable for 2s, so nothing camping the spawn can pop you.
- **Secure Contain Protect** (`src/game/scp.js`), inspired by the SCP Foundation wiki (scp-wiki.wikidot.com, CC BY-SA 3.0; the art, patterns and items here are this game's own takes). You arrive in a containment chamber facing three sealed cells: one ahead, one on each side (the camera looks ahead here so they stay in view). A siren sounds, a cell's blast doors slide open and an anomaly walks out; kill it and the siren sounds again for the next cell. Three per run, picked at random from SCP-000 to SCP-010; the exit opens after the third.
  - SCP-000 [REDACTED]: fans of black bars, walls of bars sweeping the room with one gap, and it vanishes and reappears beside you.
  - SCP-001 The Gate Guardian: flaming-sword sweeps, pillars of light, spirals of feathers.
  - SCP-002 The "Living" Room: inhales you toward it, spits its furniture, grows flesh.
  - SCP-003 Biological Motherboard: circuit-line volleys, data pulses, heat vents when it overclocks.
  - SCP-004 The 12 Rusting Keys and the Door: spiralling keys; when the door opens under you, you come out somewhere else.
  - SCP-005 Skeleton Key: rings of locks that close in on you, and charges across the room.
  - SCP-006 Fountain of Youth: heals while you keep away; water rings and geysers.
  - SCP-007 Abdominal Planet: orbiting moons, storm cells, slowing rain.
  - SCP-008 Zombie Plague: sickening spray, spit rings, the infected keep coming.
  - SCP-009 Red Ice: alternates a freezing phase (shards) and a boiling phase (pools).
  - SCP-010 Collars of Control: shielded by three collared thralls; break them to hurt it before it collars more.
- **Each anomaly drops its own item** (45% chance; Source: SCP Foundation): [DATA EXPUNGED] ring (bars and stuns a foe every 10th hit), Gatekeeper's Flame sword (burning hits, a flame arc every 4th swing), Living Upholstery robe (kills become flesh furniture turrets), Wetware Coprocessor ring (rate of fire climbs with hits, then overheats in a burst), The Thirteenth Key dagger (the 12th hit on a foe unlocks a big burst), Skeleton Key prism (blink through walls, landing breaks armour), Spring-Soaked Garb (stand still: a healing, cleansing spring), Pocket World orb (a tiny planet that pulls foes in, with moons and storms), Patient Zero Canister (infected foes rise as zombie allies), Red Ice Bow (hits leave red ice that slows, then shatters), Collar Remote mace (collared foes shoot their allies, then the collar blows).
- **Breached Site** set piece in the Ogre Bluffs, Goblin Warrens and Gorgon's Reach: a lab outpost guarded by a Containment Drone (alarm rings, laser strikes); killing it opens the portal.
- Enemy objects are pooled: spawning now clears timers a previous monster's brain left behind.

## Early loot and dungeon dressing
- **Early drops**: low-tier monsters drop gear about twice as often (tier 0-2 monsters: 9-10% instead of 4%), early drops lean a tier higher, half of weapon, ability and armor drops now suit your class (was a third, armor never), potions drop a bit more and stat potions start from tier 2 monsters.
- **Dungeon dressing** (`src/game/dressing.js`) for the standard dungeons: each has its own floor pattern (flagstones, honeycomb, wet tiles, riveted plates with lava seams, mud, cobbles, moss, marble checker, ice, herringbone, void runes), its own wall faces (skull niches, wax comb, dripping stone, glowing iron, mossy brick, barred windows, roots, pale blocks, ice blocks, red brick, rune-cut obsidian), fixtures on the walls (sconces, banners, chains, cobwebs, drips, vines, icicles, runes) and props on the floors (coffins, graves, candles, honeycomb, amber, puddles, anvils, embers, reeds, cages, straw, glowing mushrooms, statues, rugs, candelabras, armor stands, snowdrifts, ice and void crystals, rune circles, tentacles...). All purely visual.
- **Room shapes**: two new room shapes (diamond, and a ring of columns), and square/octagon rooms get buttresses along their walls so they are less boxy.
