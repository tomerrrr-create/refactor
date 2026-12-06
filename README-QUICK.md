# Follow Your Intuition — Quick Guide

A browser-based canvas for meditative pixel art and evolving color patterns. Draw on a square grid, explore palettes, and run an evolution continuously or one generation at a time. Touch and mouse are supported, with English, Hebrew, Russian and Dutch interfaces.

For complete interactions, engine behavior, compatibility and maintenance instructions, read the [extended guide](Readme.md). This page is a short overview.

## Create and choose colors

- The brush cycles through **Paint → Continuous → Copy**. Continuous (white triangle, factory default) connects points while dragging; ordinary Paint uses a gold triangle. Copy keeps its outlined triangle and transfers a source color to the brush footprint.
- A tilted gold orbit around the brush color marks a match with the first color in the current sort or the configured anchor for the selected tool.
- Tap the palette, color or sorting controls for their ordinary actions; swipe upward for their pickers/settings. Hold Color for 600 ms to select the first Luminance color when **Luminance Anchor** is on, or the first color in the current sort when it is off. Hold for 1,200 ms total for rainbow.
- The color and palette pickers share a frame, backdrop and top navigation anchor. Their top palette icon switches between the two views. Palette categories are **23, 64, 264 and •**.
- In the palette catalogue, tap an icon/name to reveal its color preview. Tap again to show its icon/name while keeping it selected, or choose another tile. A single gold border follows your latest choice. **Apply** changes the artwork palette; closing the picker discards the preview.
- Palette sorting preserves visible board colors and the selected paint color while changing their palette indices.
- A single board-size button starts at **+**. Tap to resize in its displayed direction; swipe down to toggle **+ / −** without resizing, or up for the exact-size dialog. It returns to + on a fresh app load.
- Hold Sort to choose a sorting method from a compact strip, while paused or running. Technicians → A/B Test → **Sort Strip: Show All Methods** defaults to off in every profile and shows only that profile’s cycle methods in their configured order. Turn it on to show all methods. Each profile remembers its choice in this browser automatically; Profile Reset restores Off. Swipe/drag Sort left or right to select Luminance; swipe up for Sorting Cycles. Tap still cycles your enabled methods. The brush picker’s mirrored Sort uses the same gestures.
- Holding Symmetry for 600 ms selects Kaleidoscope directly. Ordinary taps still cycle symmetry modes.

## Select and run an evolution

Select an evolution, then use **Single step** or **Play/Pause**. Selection alone does not advance the board. During playback, tapping a different ordinary evolution switches the running engine; switching into or out of Breathe requires manual Pause.

Tap a cycling evolution to change its mode. Paused cycles include Off; running cycles skip Off. Hold an evolution for its explanation, or swipe upward for supported settings while it is selected, including during playback. Breathe is a visual animation without Single step and pauses when its mode changes.

During playback, hold an inactive simulation with multiple modes to open a small icon strip above its button. Technicians → A/B Test independently enables **Mode Strip: Touch Hold** (default on) and **Mode Strip: Mouse Hold** (default off); choices persist in this browser. Both inputs behave identically when enabled. The currently displayed mode appears first, followed by the remaining cycle modes. Selection prepares its mode while the current simulation keeps running; tap the simulation button to activate it. Enable **Simulation Strip: Play on Selection** under A/B Test for immediate handoff instead. This switch is saved per profile, defaults to off in all three profiles, and resets to off with Profile Reset. Sorting and desktop right-click are unchanged. The board remains visible and running; a uniform 60% shade covers the control panel including the source button. Tapping that shaded button dismisses the strip without switching playback. Strip and shade fade in/out together (160/220 ms), or switch immediately with reduced motion. Dismissal does not activate a simulation. When disabled, paused or holding the active control, the old reset/explanation remains. Desktop right-click is unchanged.

Game of Life and Chi Flow each have three configurable cycle positions, shown with zero, one or two stars. In their settings, select a position, then choose a preset or edit its rules. **Save** commits the draft; **Cancel** discards it. Ordinary taps cycle the assigned positions. When its evolution is selected, swipe right/left to commit the next/previous preset to the active cycle position, exactly like selecting it in settings and saving. The number of stars stays unchanged, and other positions retain their presets. The order follows the preset buttons in settings, wraps at either end and stays physically right/left in every language. Chi Flow loads the selected preset’s full Magnetic Reach. Paused swipes do not paint; running swipes retain playback and the generation counter. Swipes are blocked during macro loading/playback.

The default **Gravity** cycle is Up → Right → Horizontal Gravity → Diagonal Gravity ↘ → Center. **Geometric Flow** defaults to Diamond → Hexagon → Pinwheel. **Circular Modes** defaults to Turbine 2 → Color Vortices → Turbine. Circle (π) can be enabled in Circular Modes settings.

Fibonacci cycles Golden Waves → Corner Spirals → Recursive Spirals → Golden Bloom (φ). Golden Waves evolves two waves driven in the golden ratio: encounters leave a fading trail that bends later propagation, and painting perturbs the waves. Swipe up to choose 2–8 sources or optional Smart source randomization; two sources remain the default, and Undo/Redo retains current source settings. Fixed sources remain the default, and Pause/Play retains the chosen pair. Undo/Redo, artwork files and recipes retain the wave memory; Color Advance keeps the existing profile behavior.

Brightness smoothing starts at 10%. Cracks defaults to whole-board growth; its button cycles between Whole board and Dead cells only, with Off available while paused. Tree is a separate simulation in the third Geometry drawer. By default its button offers only Living Tree (F), with a separate naive tree icon, plus Off while paused. Technician → Features → Tree: comparison modes (Off by default, saved per profile) exposes F → Classic → E → D → C → B → A → Off and all choices in the preparation strip. Off is skipped while running; turning comparisons off switches the active variant to F without clearing or pausing. Older artwork and macros still restore their recorded modes with the flag Off. A keeps the pre-improvement renewal, B keeps the longer, spaced shoots, and C checks new shoot growth against the displayed bent branches. D adds a continuing leader with smaller side branches and varied spacing. Classic uses the former Living tree drawing; A/B/C/D/E/F share Living settings. A–E retain Hebrew letter icons א׳/ב׳/ג׳/ד׳/ה׳, while F always uses its naive tree drawing. Classic retains the original finite growth. F retains E’s foundation, renewal, leaves and optional seasons, with gentler proportional thickening and support from daughter branches to keep the trunk and crown balanced. E preserves A’s foundation and adds selective renewal using full displayed-path clearance and persistent local density, with a modest conditional length bonus. New E runs also grow sparse paired leaves on established fine twig tips. Its Foliage group has Leaf density (35% default, zero for bare wood) and Leaf color variety (0–100%, default 0%). Zero variety preserves the existing leaf colors and lifecycle; raising it makes more visible palette colors available, with stable individual leaf colors, varied aged/falling shades and color-preserving ground darkening; these settings are shared by E/F and retained through Undo/Redo. Leaves follow bending, use palette contrast and preserve gold/manual marks. Older E recipes retain their recorded bare/static-foliage engine. New leaves progress through budding, maturity, palette-based aging, gentle drifting fall and a rest before rebudding; clusters run on different seeded timings. New fallen leaves settle into a shallow ground layer, darken and decompose over time. E also has optional Seasons (Off by default) and Season length (1,200 generations; 300–3,000). Spring favors budding, summer holds foliage, autumn favors shedding and winter favors rest, with gradual transitions. Season settings are shared by E/F, saved per profile and retained through Undo/Redo; changing length preserves progress. Pause freezes motion and aging; history/macros retain exact attached, falling and ground-leaf state while Undo/Redo preserves preferences. A/B/C/E/F retain the original foundation; D changes its branching as well. Living variants renew and thicken branches. In B/C/D, new shoots establish before splitting, and thin tips keep extending instead of immediately producing exhausted forks. After a maturation period, added branch weight gradually bends the crown while the trunk stays anchored. Swipe up for separate Classic and shared Living settings; Living also offers New buds, Branch thickening, Wait before bending (240 generations by default) and Branch bending (45%, on by default). Restore bending defaults resets only the wait/strength draft to 240/45%, without clearing the artwork. Moving branches reveal the artwork underneath and preserve hand-painted marks; individual leaf timing remains varied, including when the optional seasons are enabled. Undo/Redo preserves the selected mode/settings, and recipes restore the full living structure. Cracks always uses the selected brush color and starts with Fibonacci Bloom growth defaults. Its settings use manual controls followed by colored preset tiles.

**Resonance** starts in the second drawer. Its default cycle is Circular Empathy → Interference → Diagonals → Heart → Cosmological Empathy. Crosshatch and Clouds are available in the same settings dialog. Each map remembers its own Frequency and Strength, and Phase motion is shared.

The simulation panel shows **DRW** for drawing or **WAV** for Wind effects. Tap this switch to select the tool. In **WAV**, tap the upper button to cycle Paint color rings → Local ripple → Move existing colors, or swipe up for settings. To use separate Color/brush and Wind buttons, turn off **Brush / Wind Selector** under Technicians → A/B Test.

## Simulation drawers

Three drawers are available by default, each with two rows of five places. Swipe left for the next drawer and right for the previous one, or tap the switch at the bottom center to advance. The highlighted pagination dot shows the current drawer. A new app load starts at drawer one.

- Switching drawers leaves the selected evolution and its run in place. Play/Pause and Single step still control it from another drawer, and a marked pagination dot identifies where it is.
- On a fresh start, the controls are arranged as follows, from left to right in every language.

| Drawer | Top row | Bottom row |
| --- | --- | --- |
| 1 | Chi Flow, Magnet, Game of Life, Brightness Evolution, Islands | Nudge, Gravity, drawer switch, Erosion, Cracks |
| 2 | Circular Modes, DLA Growth, reserved Breathe slot, Living Network, Turing | Resonance, empty, drawer switch, empty, Geometric Flow |
| 3 | Penrose Crystal, Octagonal Crystal, empty, Voronoi Cells, Fibonacci | Pinwheel Tiles, empty, drawer switch, empty, Tangent Circles |

Breathe starts off and appears in its reserved slot when you enable it in **Technicians → Features**.

Swipe up on the drawer switch or press **Alt+ArrowUp** to open **Evolution Map**. While paused and outside macro loading or playback, select a simulation and then its destination. An occupied destination swaps the two controls. An empty destination moves the control.

**Save & Close** applies the arrangement and saves it to the active profile. **Cancel** or Escape discards the layout draft. **Reset to Default** restores the factory layout in the draft. The arrangement can be edited without changing artwork, engine state, Undo/Redo or recipes.

Nudge is a movable simulation inside the drawers with the same idle, armed and playback colors as the others. One-shot Contours stays below Symmetry outside the drawers. Nudge cycles Brighter → Darker → Off while paused, skips Off while running, and acts through Single step or Play. Contours applies one pass immediately; swipe upward for its settings. In Simulation, swipe/drag down on Contours to replace it with Separators; swipe down on Separators to return. Symmetry stays visible and no longer switches to Separators.

## Settings profiles

Technicians provides three fixed profiles with saved baselines and session drafts. Switching profiles restores the current draft. The star means **different from that profile's factory defaults**, not “unsaved”; saving a customized profile does not remove its star.

On a fresh installation, profile 1 opens with a random active palette, a 21×21 random board, Small relative separators, a size-1 continuous brush, creation mode and the Gold theme. Profile 2 shares profile 1’s factory settings, except it opens directly into a paused 249×249 random Simulation board, without separators and with the first color of the active sort selected. Profile 3 retains its separate startup palette, size and theme. Selecting a profile remembers it for the next opening; fresh installations start with profile 1. Technicians → Startup edits the existing startup fields. A/B Test → Create / Evolve on startup is stored per profile, off by default in profile 2 and on in profiles 1 and 3; personal changes persist.

Use **Save to profile** to retain simulation-rule, cycle and brush-shape edits for future app openings. Dialog Save applies working settings; it is not the same as Save to profile. Startup/display preferences and drawer layouts follow their own autosave rules. Profile Reset restores the selected profile's factory preferences without replacing the drawing or the other profiles.

Swipe upward on the simulation-entry control to open Technicians. Holding that control enters simulation mode and initializes the board using the selected profile's initialization preferences.

## Save, replay and history

The Save modal exports **PNG images**, **JSON artwork projects** and **TXT action recipes/macros**. Settings TXT is exported through the profile actions. Loading distinguishes settings TXT from recipes. Settings imports apply preferences without replacing the board; JSON restores artwork and clears drawing history. Browser preferences do not automatically save artwork.

Reset recipe requires confirmation and a successful backup share/download flow before clearing the journey and capturing a new beginning. Cancelling sharing preserves the old log. It does not clear the board.

Undo/Redo retains up to twenty artwork actions. Undo during playback pauses the run and restores the relevant history checkpoint. Recipe replay uses recorded rules and timing/generation targets; deterministic behavior and resumable runtime support depend on the engine. Use JSON to preserve a particular board and TXT to preserve its journey.

## Code map and maintenance

| Area | Main files |
| --- | --- |
| Board, rendering, history and playback | `js/app.js` |
| Layout, icons and styles | `index.html`, `styles.css`, `js/dom-elements.js` |
| Drawers and layout migration | `js/evolution-drawer.js`, `js/evolution-drawer-settings.js` |
| Modals, gestures and preset editing | `js/ui-modals.js`, `js/picker-gestures.js`, `js/preset-cycle-editor.js` |
| Profiles and settings transfer | `js/profile-controls.js`, `js/profile-state.js`, `js/workspace-settings.js` |
| Palettes, ordering and defaults | `js/data/palettes.js`, `js/colors.js`, `js/constants.js` |
| Evolution engines | `js/simulations.js`, `js/simulations/` |
| Localization | `js/i18n.js` |

Preserve existing JSON/recipe compatibility and internal engine IDs: Chi Flow uses `sandpile`, Cracks uses the legacy `contour` identity, and Resonance uses `cymatics`. Drawer layout is a profile/settings preference. Current layouts have thirty places across three drawers. Older ten- and twenty-place layouts remain readable.

Follow [AGENTS.md](AGENTS.md) and the extended guide before repository work. Apply relevant application/shared tests and browser checks for UI changes; exclude experimental Studio work unless requested. Update all four languages when changing interface text. For build, PWA cache maintenance and the validation matrix, use the [maintenance section](Readme.md#local-development-and-maintenance) of the extended guide.

Technicians → A/B Test groups its switches into four independent submenus: Drawing & Color, Modes & Gestures, Startup & Intro, and Evolution Drawer. They start collapsed whenever Technicians opens. Existing defaults and saved choices are unchanged.
