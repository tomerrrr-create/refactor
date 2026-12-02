# Follow Your Intuition — Extended User and Maintainer Guide

Follow Your Intuition is a browser-based canvas for meditative pixel art and evolving color patterns. Its two working modes are **creation** and **evolution**. Draw, copy, reorder colors and explore cellular or spatial behaviors on the same square board.

This is the complete guide to the application's current interactions, defaults, engine behavior and file compatibility. [README-QUICK.md](README-QUICK.md) is a shorter overview; use the details here when its older summaries differ. Internal identifiers are shown where they matter for maintenance; displayed names may differ.

## Contents

- [Using the app](#using-the-app)
- [Three settings profiles](#three-settings-profiles)
- [Project structure](#1-project-structure)
- [State management and rendering](#2-state-management-and-rendering)
- [Color engine and palettes](#3-color-engine-and-palettes)
- [UI, localization and modals](#4-ui-localization-and-modals)
- [Simulation integration](#5-simulation-integration)
- [Evolution engines](#6-evolution-engines)
- [Additional systems](#7-additional-systems)
- [Art logger and macro replay](#8-art-logger-and-macro-replay)
- [FYI installation and offline use](#fyi-installation-and-offline-use)
- [Local development and maintenance](#local-development-and-maintenance)

## Using the app

### Creation and color selection

After the opening animation, the first tap or click opens **Creation / Evolution**, with localized labels beneath the enlarged, thin-line Evolution control symbol, separated from the board choices by a 20px gap. Evolution uses the default Gravity icon. Selecting a board highlights it in gold, then both choices and the Evolution symbol dim together to 40% opacity as the centered **Origin** and **Mine** actions fade in, in reading order. The dialog keeps its size. Hover, keyboard focus and pressing are indicated by an underline. **Mine** opens the selected board with the current settings. Creation keeps the displayed board. Evolution uses the active profile’s Init size and brush size, fills the board with random colors from the active palette, and starts the brush at the first color in the active sort order. Escape closes the choice and continues with the displayed board. Technicians → A/B Test → **Create / Evolve on startup** is on by default. Turn it off to return to direct interaction after the opening animation. The setting is saved in this browser. **Open startup choices** sits next to the reset actions at the bottom of Technicians and reopens the same dialog while playback is paused and no macro is loaded, even when the automatic opening prompt is off.

Both actions fade the whole screen to black, prepare the selected board and its controls while covered, then reveal them together. **Origin** clears the app’s local settings and profile drafts during a reload and keeps the screen black until the selected board is ready. For Evolution, the same board and brush initialization uses the factory settings loaded after the reset. Entering Evolution through this dialog with either action keeps an active Expansion (64 colors) or Resonance (264 colors) palette. Otherwise, it draws a random palette from those two groups, excluding Basement. Reduced-motion mode switches immediately.

The brush cycles **Paint → Continuous → Copy**. The white filled triangle indicates Continuous mode, which fills gaps between successive pointer positions; the gold filled triangle indicates ordinary Paint without automatic completion. Copy retains its black triangle with a white outline. These indicator colors do not select the paint color. The factory default remains Continuous, so a fresh default session starts with a white triangle. Color, footprint size, shape and symmetry still apply. Continuous strokes connect samples within a gesture; leaving the canvas breaks the segment. Copy mode copies a dragged source tile onto the destination footprint.

The brush picker offers **Circle, Square, Diamond, Ring and a horizontal Line**, in sizes **1, 3, 5, 7, 9, 11, 13, 15 and XL**. **XL** is 23 cells wide in the brush picker, size swipes, Init and Startup. Profiles continue to save the XL selection, while recipes replay the cells actually painted. Older XL=21 preferences still migrate to the XL slot. Footprints clip at board edges. With no selected color, tapping advances a tile's palette entry or removes its protected gold flag; painting a drag uses its source color. Rainbow chooses random palette entries while painting.

The Color/brush button uses a thin silver ring around dark swatches that fall below 3:1 contrast against the black control panel. The center shows the selected color. An open ring indicates no selected color, and the palette mosaic indicates Rainbow. A thin gold orbit gives the brush swatch a Saturn silhouette when it matches the first entry of the current sort, or the configured color for the selected Magnet, Game of Life or Contours operation. With no evolution selected, applying Contours or saving its settings makes its line color the reference until the next evolution or panel switch. Luminance uses the darkest color of the palette independently of sort order. The ring also follows a manual Magnet anchor and does not change the brush color.

Brushes also work while a simulation runs: taps and drags change the current board, and the simulation continues from those edits. Wind and brushes are mutually exclusive board tools. In the standard layout, tap Color/brush during Wind to return to drawing with the previous brush. Loaded macros block manual painting.

Technicians starts with **Update**, followed by **A/B Test**, **Display**, **Macro** and **Features**. **A/B Test** contains the brush modal option, drawer layout, names, borders and grids, Remember Simulation Modes, Luminance Anchor and the Create / Evolve on startup switch. **Display** contains Zoom, Bloom, Smooth and Glow Pulse. **Macro** contains Dimming and Display Icon During Macro. **Features** contains Geometric Flow, Breathe, Fibonacci and Patterns. Below Profiles, **Reset this Profile** restores the active profile and **Origin** runs the same full local reset as Origin in the opening dialog, returning to the currently open workspace.

Technicians includes **Luminance Anchor (Magnet, GOL, Contour)**, on by default and stored separately in this browser (`colorGridLuminanceAnchorV1`). The Luminance sort bird marks the choice in all three settings dialogs. Turning the technician switch on uses the first Luminance color for all three. Turning it off restores the first color of the current sort for all three, with Magnet’s root index reset to `-1`. Individual dialogs remain editable. Saving updates the combined switch to On only when all three use Luminance, without changing the other dialogs. Cancel leaves the switch unchanged. Each app load applies the stored technician choice after profiles load. Explicit profile/settings loads refresh the combined choice. Profile Reset restores Luminance for all three. Recorded actions use their own rules.

Technicians → A/B Test includes **Brush Modal: One Page Colors**, on by default when no browser preference has been saved; an explicit saved Off choice is retained. Its on/off choice is stored only in browser-local storage (`colorGridCompactColorPicker`), survives reload/reopening, and stays independent of profile switching, profile Reset, and settings import/export. Unavailable browser storage leaves the current session usable. Enabled, the brush/color picker shows the complete palette plus Rainbow in a compact grid instead of 24-color pages. Its density adapts to viewport height; the brush tools may still scroll on short screens. Selected colors and Rainbow retain a black/white frame painted above their color fill in both picker views; larger tiles also show a check badge. The temporary hover/drag candidate has a separate thin gold frame. Mouse hover or pointer contact shows an enlarged color preview; movement is coalesced to animation frames and reuses the preview content while staying on the same tile. Internal tile gaps belong to the nearest tile, avoiding preview flicker. Dragging adjusts the candidate and releasing inside the occupied grid commits through the existing selection path. Releasing outside or cancelling makes no selection. Keyboard activation remains available. Turning the switch off restores paging and remembers that choice for subsequent visits. The experiment lives in `js/compact-color-picker.js` with a small rendering branch in `ui-modals.js`.

### Controls and gestures

Desktop tooltips for the drawer switch, Wind, Color/brush, Symmetry, Game of Life, Sort and Cracks describe the primary click action. Play/Pause, Single Step and the Creation/Evolution switch also have hover labels. See the gesture table and in-app Help for other actions.

| Control | Tap/click | Swipe/drag up | Swipe/drag down | Hold or horizontal swipe |
| --- | --- | --- | --- | --- |
| Palette | Next palette in current group | Palette catalogue | Initialize a random evolution board while paused | 600 ms: next palette group with color adaptation; horizontal: brush size |
| Color/brush | Next color | Brush picker | Clear selection | 600/1,200 ms: first palette entry/rainbow; horizontal: brush size |
| Sort | Next enabled method | Sorting settings | — | 600 ms: first enabled method |
| Symmetry | Next symmetry | Symmetry Off | — | 600 ms: Kaleidoscope |
| Separators | Next separator value | Separator settings | In simulation interface: return to Contours | — |
| Contours (simulation panel) | Apply contour lines once | Contour settings | Show Separators in the same position | 1,200 ms: explanation |
| Evolution entry | Switch control panels | Technicians | Go Dark | Horizontal: Go Dark; 600 ms: initialize board |
| Go Dark | Fill with current palette index zero | Visit somewhere | — | 600 ms: initialize as with Evolution entry; requires paused playback |
| Evolution | Cycle its modes | Supported settings when selected | — | 600 ms: reset cycle mode; 1,200 ms total: explanation above board |
| Wind (simulation panel) | Paint color rings → Local ripple → Move existing colors → Off | Wind settings while active | Off immediately | Alt+ArrowUp: settings |
| Resize +/− (one button) | Next preset size in the displayed direction | Custom size dialog | Toggle +/− only | — |

Touch and mouse use the same Pointer Events gestures; double click is not required. A recognized swipe suppresses the tap and cancels hold timers. A soft glow marks an available opening gesture. Settings open for the selected evolution while paused or running, without starting or pausing it. During Breathe, some color/palette/sort controls retain additional restrictions; the table does not override disabled controls.

Save and the Creation/Evolution panel switch are hidden and unavailable while any simulation or Breathe is playing. Both return after Pause or Stop and stay available during single step and Wind. A panel transition requested just before Play cannot later switch panels or pause the running simulation.

Holding Color for **600 ms** selects the first Luminance color when the technician Luminance Anchor is on, and index zero of the current sort when it is off. Taps continue from the selected color in the active sort order. Continuing the hold to **1,200 ms total** selects rainbow. The next tap exits rainbow and selects the first color in the current sort order. A downward swipe clears the color/rainbow selection while retaining brush size and symmetry. Horizontal swipes change brush size with the same direction, wraparound and temporary size feedback as Palette. Both gestures are inactive in Wind. The brush picker opens on the page containing the selected color, marks the selection and has a separate rainbow indicator. A tiny vertical digit stack immediately to the physical left of the rainbow tile shows the current palette’s total color count, without adding a grid cell or changing picker geometry; the rainbow accessible label includes the full count. It includes shape/size choices, color-page navigation and access to Sort and a mirrored Symmetry/Separators utility. The mirror shows Separators while they are shown on the simulation toolbar; otherwise it shows Symmetry. A downward swipe on mirrored Symmetry does nothing; on mirrored Separators it restores Contours on the toolbar and Symmetry in the picker. The palette catalogue header shows 23, 64, the current palette icon, 264 and a centered dot (•) in one row. The four thin serif symbols use a consistent 18px size on desktop and mobile and browse Origin, Expansion, Resonance and Basement respectively; localized category names remain as accessible labels and hover titles. Only the selected symbol glows gold; inactive symbols use darker gray (#686d65) to distinguish the selected category. Tab backgrounds and borders stay transparent. There is no category-description row. The center palette icon opens the brush picker. Both views show the same current-palette artwork at 28px, with matching 44×44px navigation targets and a fixed center during handoff; keyboard focus follows this navigation button. The footer shows the current or previewed palette icon and name beside Apply; only the header palette icon navigates back to the brush picker. Names follow the appropriate reading direction. Color and palette pickers share the same responsive width (340px maximum, viewport minus 48px on narrow screens), a viewport-relative top edge and matching centers for the palette navigation controls; both headers use the same subtle full-width divider beneath the navigation row. Their shared solid frame and destination header remain opaque while the old body fades out over 140 ms, followed by a short 20 ms pause and a gentle 260 ms fade-in of the new body, completing the transition within 420 ms. The two grids never overlap, and body dimensions remain fixed during the frame resize to prevent squeezing. The top edge and navigation center stay fixed; the bottom edge smoothly adjusts to the destination height. Reduced-motion mode switches immediately. Both pickers share a 90% black backdrop that stays constant during handoff; only body opacity and panel height animate. Panel heights remain content-dependent and scrolling stays inside the available viewport. The main palette catalogue shows at most three rows of three columns, with the remaining palettes available through internal scrolling; short viewports can show fewer rows. Each tile initially shows only its prominent palette icon (44px holder with 40px artwork) and name. Clicking a tile replaces its contents with a centered color grid up to 80px wide: 3×3 for Origin (23), 4×4 for Expansion (64), 7×7 for Resonance (264), and 3×3 for Basement. Only cell density changes; the outer preview size stays the same, without resizing the tile or changing the artwork. Clicking it again toggles only the preview display: its icon/name return while its draft selection and Apply eligibility remain. Selecting another tile moves the single gold selection border to that tile and restores the previous icon/name. Opening starts with that border on the applied palette; once a draft is chosen, the applied palette loses its gold border. Only one draft palette can be selected, retained while browsing categories. Apply commits through the existing palette/adaptation/history path and closes the modal; it is disabled without a draft or when the draft is already applied (except when selecting a macro palette override). Closing, Escape or navigating to the color picker discards the draft. Reopening starts from the applied palette, with no draft. Startup's separate palette chooser retains immediate selection. Preview colors are sampled evenly across the fixed preview order, including both endpoints. Names remain readable with full-card touch targets; Basement retains its per-palette color count below the name.

Keyboard shortcuts depend on the focused control: **Alt+ArrowDown** opens Sort settings on Sort, separator settings on Separators, and **Alt+ArrowUp** opens active Wind settings on Wind. See [Help, accessibility and layout](#help-accessibility-and-layout) for the available keyboard paths and limits.

Sorting remaps tile indices and the selected brush color to preserve their visible colors. Selecting a different palette changes the available colors and clears the ordinary paint-color selection. Holding Palette advances to the next group and adapts indices to its color count as one history action. Swiping Palette down enters Evolution and initializes a 249×249 board with random colors from the current palette. It selects the brush color using the same rule as holding Color for 600 ms: the darkest Luminance color with Luminance Anchor enabled, or the first color in the active sort order with it disabled. It applies the initialization brush size and symmetry preferences, removes separators and records the new board as the start of a recipe. The gesture is unavailable during playback or with a macro loaded. Palette positions named “darkest” or “lightest” in several engine controls mean the first or last entry of the **current ordering**; custom sorting can change their physical brightness. Startup's darkest/lightest choices instead resolve actual luminance.

### Board size and separators

In the Creation control panel, the right column places Symmetry first, Separators second and the unified Resize +/− control third. Undo and Redo sit at the bottom right and left edges respectively. Both panels share the same seven-button bottom row, physically left to right: Redo, Save, Invert colors, Sort, Random, panel switch, Undo. Sort is available in Creation with the same tap, hold and swipe-up settings as in Simulation. Both panels use the same five central grid columns, including mobile and interface zoom; the other Creation controls retain their relative alignment around Palette. In Creation, Go Dark sits directly below Palette in row two; in Simulation the same button sits below Wind and above Redo in the left column. Its icon and ordinary dark-fill action are shared. Swiping up on Go Dark in either panel invokes the same Visit somewhere action as the yellow Creation control, including its random palette, size, separators and fill, history and recording behavior. Color/brush and the brush-mode triangle sit one row lower, in row three on either side of Visit somewhere; Visit somewhere remains immediately below Go Dark. In Simulation, Symmetry stays at the top right. Contours is the default utility directly below it; swipe or drag down on Contours to show Separators in that same position, and down on Separators to return to Contours. Downward swipes on Symmetry do not change the utility. The choice affects presentation only and does not paint, pause, log or add history. Creation keeps separate Symmetry and Separators controls.

One resize button starts as **+** on each fresh app load. Tap it to step through preset sizes in the displayed direction; swipe down to toggle **+ ↔ −** without resizing, painting, logging or adding history. Its upward gesture opens the existing custom size dialog accepting **1–327** in either direction. There is no visible caption or feedback bubble. Direction is session-only UI state: profiles, project/macro loading and Undo/Redo do not restore or change it. The old minus button ID remains hidden for DOM compatibility. The existing preset-step and boundary rules are unchanged. Resizing crops or pads around the center rather than resampling the image. Both preset and custom size changes are separate Undo/Redo actions: after resizing and drawing, Undo removes the drawing before undoing the resize; Redo restores them in order, including cropped or padded cells and protected gold. Resizing during playback closes the old-size simulation segment and immediately resumes on the new size with a separate history segment. Human size changes reset the Cracks/Resonance runtime for the new dimensions. Cracks snapshots never attach an old-size runtime to the resized board; Undo restores its earlier runtime with the earlier board. Startup and initialization preferences use the validated preset-size list in `constants.js`.

The separator control uses its original hash (#) icon, including when mirrored inside the brush picker. None in relative mode and zero in absolute mode show the icon and any value badge in gray (#424242), matching inactive Symmetry; nonzero settings retain their white appearance. Relative separators use **Large, Medium, Small and None**, adapting width to board density and display size. Their logical values are 5/3/1/0, not literal pixel widths. Separator settings also offer an absolute-width cycle; unavailable widths are filtered to preserve tile space. Recordings and artwork snapshots retain resolved widths, including fractional values. A profile's Medium value of 3 therefore does not mean an unconditional 3-pixel gap.

### You are the wind (experiment)

In the standard layout, Wind has a dedicated control in the simulation panel, directly below Color/brush, outside the simulation drawers. Tap Wind to cycle **Off → Paint color rings → Local ripple → Move existing colors → Off**. The inactive Wind control previews the effect that the next tap will select in gray (#424242), matching inactive Symmetry. Paint color rings previews three expanding rings in fixed turquoise, coral and amber inside a square board. Local ripple previews a silver circular front bending three lines of the existing drawing. Move existing colors uses a gold dot and a wave front when active. Both control layouts and the settings dialog use the same artwork. Color/brush keeps its brush icon and color. Swipe down on active Wind to switch it off immediately from any effect, restoring brush controls and committing pending waves through the normal exit path. Swipe up on active Wind for settings, or press **Alt+ArrowUp** on its focused control. Wind remains independent of the selected evolution and is fixed outside both simulation drawers. With Remember simulation modes on, swiping down preserves the effect for the next tap. Completing the cycle or turning memory off makes the next tap start at Paint color rings. Tap Color/brush to switch back to the brush with its current color or rainbow, size and symmetry. Swipe Color/brush up to switch back and open the brush picker. Color/brush remains available during Wind, while Symmetry and its mirrored control are dimmed to 18% opacity and disabled until Wind ends. The Wind preview returns to gray when inactive. The button uses ordinary shared hover feedback. The stored symmetry choice remains intact but does not affect Wind. Escape exits Wind when no dialog takes precedence.

Technicians → A/B Test → **Brush / Wind Selector** is on by default. Turning it off restores the separate Wind and Color/brush buttons and saves that choice in this browser. When enabled, the lower Wind slot shows the active tool in the same lettering style as the Help control. It reads **DRW** for drawing or **WAV** for Wind effects. Brush is the initial tool. The upper slot shows the current brush control or the active Wind effect, with a brief fade on tool changes. In Wind, tap the upper control to cycle effects continuously or swipe up for Wind settings. Use the lower switch or Escape to return to the brush.

Switching tools or Wind modes does not pause a running simulation. Returning to Creation switches Wind off and commits any pending fronts, so its active tool is never hidden. Other controls retain their ordinary enabled/disabled rules; before another panel action edits the board, active ripples stop and commit without blocking that action. Loading a macro exits Wind. Touch/click the board to send an expanding colored ripple; drag to emit a trail. A second touch while ripples are active stops all fronts and commits the artwork painted so far; moving during that stopping gesture does not create new fronts. A subsequent touch starts painting again. The **Move existing colors** mode exchanges existing colors radially across the moving front, preserving color counts and protected gold cells. It deforms the artwork without generating palette colors; a uniform board therefore remains visually unchanged. **Paint color rings** follows the active sorted palette and overwrites touched areas, including gold cells. The first tap starts at the brush color or, when it is unset, the touched cell color. Each subsequent tap that starts a wave begins at the same color as the outermost ring reached by the last painted wave, even after an early stop. Changing the palette, sort, selected brush color or board size starts a new color sequence. Drag-trail samples retain their existing color progression. Recipes continue to store each wave’s resolved starting rank. **Local ripple** moves existing colors a short radial distance and returns most pairs behind the moving front. Each cell can belong to only one pair per wave, so a color cannot repeatedly ride the front to the edge. Roughly three quarters of spatially selected pairs return; the rest leave a small permanent change. This mode preserves color counts and protected gold cells and does not use palette sorting. Overlapping waves can interact; interrupting a wave commits its current positions. All three modes work independently of the ordinary brush size and stored symmetry.

**Settings** opens a native dialog with three icon buttons in the same cycle order, selecting Paint color rings (default), Local ripple or Move existing colors, speed (25–300%), range (15–100%), displacement strength (25–300% for Move existing colors; 25–1,000% for Local ripple, default 300%), color density (0.25–3×, paint mode only), and a drag-trail toggle. Opening settings stops active fronts first. Changes are drafts until Save; Cancel, Escape and outside dismissal discard them, while Reset updates only the selected mode in the draft. Each mode retains its own speed, range, trail and applicable strength/density values; switching icon buttons restores that mode’s values without changing the others. Legacy shared settings are retained for both original modes when first migrated, and Local ripple starts at defaults. Entering Wind restores the selected effect’s saved parameter values. New or missing preferences start at 300% strength. Settings persist separately in browser storage (`colorGridWindSettingsV1`); they are not profile or startup settings. Wind commands carry their own effective settings, so replay does not depend on or overwrite those preferences. New INIT_STATE recordings additionally retain protected gold-cell indices; older recordings without that optional field retain their original playback behavior. While the settings dialog is open, Escape closes that dialog and stays in Wind.

Use the tool switch in the experiment or cycle Wind through Off in the standard layout. **Escape** returns to ordinary drawing in either layout. Losing window focus or hiding the page also exits safely. Exiting keeps the artwork painted so far and stops pending fronts. No simulation restarts automatically. Each continuous group of overlapping ripples becomes one Undo/Redo action when the fronts settle; exit commits a group still in progress. During simulation playback, the first wave of a batch checkpoints the preceding generations, as a live brush stroke does. Undo returns to just before the latest batch and Redo restores that segment. Older recordings retain the history boundaries already recorded in the file. New recipes record versioned `WIND_WAVE` commands for accepted wave emissions (including sampled drag trails), with origin, relative milliseconds, paint-base rank and effective mode/settings, followed by `WIND_END` for a natural finish or explicit stop. The first wave anchors to the recorded generation when a discrete simulation is running; subsequent wave samples and the end use the batch’s relative clock. Playback runs the existing wave engine on the evolving board alongside the simulation, without a final `DRAW_STROKE` jump or per-frame board recordings. Pixel-exact replay is not promised. Exporting an active batch terminates only the exported copy at the current elapsed time. Old recipes using `DRAW_STROKE` retain their original final-result playback. Cancelling playback also pauses its simulation and cancels pending wave frames and command timers. Importing a replacement macro validates it first, then cancels the previous replay before installing the new queue; an invalid replacement leaves the current replay intact. Wind mode itself is temporary and is not saved as a startup/profile preference.

At most six fronts run concurrently; dragging is sampled at 100 ms or longer with a minimum spatial interval. Idle Wind requests no animation frames. Reduced-motion mode applies each ripple without an expanding animation. Wind leaves the stored symmetry choice unchanged.

### Evolutions, play and cycles

Select an evolution, then use **Single step** for one generation or **Play/Pause** for continuous generations. Painting and copying remain available during playback. Swipe up on the selected evolution for supported settings; opening does not pause it. Live saves record effective rules at the current generation.

Tapping a different ordinary evolution ends the old run and immediately starts the new one on the same board, with its own generation counter and history segment. Cycling the current evolution changes its active mode without restarting and skips Off during playback. When paused, Off remains part of the cycle and disarms it. Switching into or out of **Breathe** requires manual Pause; cycling Breathe itself pauses it. Breathe animates rendering rather than discrete generations, so Single step is unavailable.

Button cycles intentionally expose a subset of the modes in settings. Magnet cycles Combined Cosmic → Cosmic → Regular → Combined Regular, with Time and Expand available in settings. Gravity defaults to Up → Right → Horizontal Gravity → Diagonal Gravity ↘ → Center. Geometric Flow defaults to Diamond → Hexagon → Pinwheel. Circular Modes defaults to Turbine 2 → Color Vortices → Turbine. Fibonacci cycles New Spiral → Branching Spirals, with Off at the end of the paused cycle. Patterns has five individually selectable evolutions. The circular modes have their own shared toolbar button. Details and compatibility rules are in [Evolution engines](#6-evolution-engines).

Technicians has a **Remember simulation modes** switch, on by default. Enabled mode remembers each simulation’s last non-Off cycle selection for the current session. Its inactive button keeps that symbol without an armed highlight. Selecting it recalls the remembered mode; the next tap advances normally. Reaching Off through the cycle shows the first mode immediately, matching what the next click selects. An inactive button previews the next selection; a selected button shows its current mode. Leaving for another simulation still recalls the last selected mode. A paused selection never starts playback; existing live handoffs continue running as before, with Breathe’s manual-Pause restriction unchanged. Wind uses the same preference for its independent tool cycle; Turing has no alternate mode to remember. Only modes are remembered, never engine cursors, generations or artwork. The switch is stored in profiles and settings TXT, while remembered selections clear on reload, profile change/settings import, profile Reset or disabling the switch. Enabling it captures the currently selected mode. Macro loading/playback neither reads nor overwrites these manual selections; recalled choices record existing effective-rule context commands, so old and new recipes do not depend on the switch. With the switch off, existing entry modes and settings-only exceptions remain unchanged.

Holding a simulation button resets only its cycle choice at **600 ms**, using the same first mode as normal entry (the configured first shortcut for Game of Life/Chi Flow). Continuing to **1,200 ms total** shows its explanation after that reset. Each stage fires once; release never advances the cycle. An inactive button stays inactive and its remembered choice/icon becomes the default when mode memory is enabled. The reset does not restore factory slider values, cycle assignments or artwork. Resonance restores the first enabled map with its saved controls. A selected engine keeps its Play/Pause state and generation clock, except Breathe follows its existing pause-on-mode-change behavior. Inactive resets never arm, pause or replace another engine. Macro loading/playback blocks the reset while the longer read-only explanation remains available. Turing and one-shot Contours have no cycle to reset; their longer hold still shows help.

Resonance shows the selected map symbol in the toolbar, drawer editor and hold explanation. The default toolbar cycle is **Circular Empathy → Interference → Diagonals → Heart → Cosmological Empathy → Off** while paused, skipping Off while running. The Resonance settings place Circular Empathy first and Cosmological Empathy last, immediately after Heart. All seven maps remain available, with cycle controls for including Crosshatch and Clouds or parking other maps. The choice persists in this browser, and the first enabled map is used on entry and long-press reset. Numeric map IDs and field calculations retain their recording behavior.

### Evolution map

The evolution overlay opens with three drawers of two rows of five. The defaults are pine green for Life, blue for Pulse and burgundy for Geometry. The drawers share gold simulation icons. Life uses topographic contours, Pulse uses parallel waves, and Geometry uses a fine diamond grid. The contours and waves use 8% opacity with the default colors. Each page has nine simulation places and a fixed navigation button in the bottom center. Every evolution appears exactly once; empty places stay invisible without shrinking the frame. Nudge is movable; the one-shot Contours/Separators utility remains outside. On first launch and in the default layout for every factory profile, physical left-to-right order is: page one top row **Chi Flow, Magnet, Game of Life, Brightness Evolution, Islands**; page one bottom row **Nudge, Gravitational Sort, navigation, Erosion, Cracks**; Pulse top row **Circular Modes, DLA Growth, Breathe, Living network, Turing**; Pulse bottom row **Resonance, empty, navigation, empty, Geometric Flow**; Geometry top row **Penrose Crystal, Octagonal Crystal, empty, Voronoi Cells, Fibonacci**; Geometry bottom row **Pinwheel Tiles, empty, navigation, empty, Tangent Circles**. Geometric Flow and Fibonacci are visible by default in their assigned slots. Breathe is hidden by default and keeps its assigned place. This physical order also applies to Hebrew. Evolution map Reset to Default restores this arrangement as a draft until saved. Existing saved layouts keep their simulation positions. When a saved layout predates Fibonacci, the legacy layout gains Fibonacci in the bottom-left slot of its second drawer when available, or in another free place. Historical ten-slot migration retains its original order. Side handles and the technician navigation experiment have been removed. In Technicians → A/B Test → Evolution Drawer, **Play: Show Border** and **Play: Show Grid** control the border and background texture independently during playback. **Pause: Show Border** and **Pause: Show Grid** control those elements while paused or stopped. All four switches default to on and remember their individual settings in this browser. Origin restores all four defaults. The border and texture fade over 400 ms whenever their visibility changes. The colored backdrop and hit targets stay in place. Reduced motion switches both immediately. During playback, the running simulation button has a soft gold halo that expands and contracts behind the icon. The halo fades on Pause or Stop and follows a live handoff to the new simulation. Technicians → Display → **Glow Pulse** sets the full expand-and-contract cycle to 0.6, 1.0, 1.6, 2.4, 3.2 (default), 4.0 or 4.8 seconds. Choose the pace while paused. The browser remembers it for the next playback. Reduced motion uses a steady halo and retains the chosen duration.

**Evolution Drawer**, the last item under Technicians → A/B Test, expands to show the border and grid switches, layout choices and names for all three drawers. **Evolution Drawer Layout** stores one of three choices in the browser. Compact is the default and places an optional silver name above the pagination dots. Tall extends the colored drawer and places the name below the dots. Below frame keeps the Compact frame and name positions, with the dots below the frame. It uses the same row heights and bottom control positions as Tall. The dots have extra top padding within the existing footer. Each drawer name can be selected inline using compact buttons on one row. The buttons show full names at every width, and the row scrolls horizontally when needed. The first drawer offers I, 1, Life, Nature and Blank. The second offers II, 2, Pulse, Orb and Blank. The third offers III, 3, Geometry and Blank. Retired names fall back to Blank. Blank is the default and shows only the dots in the same footer. In the Evolution map, unnamed drawers use their drawer numbers. These choices stay in the browser independently of profiles and layout. Creation keeps its original grid. On tap, the incoming simulation icons fade in over 260 ms. On a horizontal drag both drawers, including their icons, backdrop and any in-frame name, move with the pointer inside the fixed frame. Releasing after a long drag or quick flick switches drawers and finishes the slide from the current position. A short, slow drag settles back to the original drawer. The pagination dots stay in place and the highlight fades directly to the new active drawer once a swipe commits, including when wrapping between the first and last drawers. Reduced motion switches immediately. Tap advances to the next drawer. With a desktop pointer over the drawer, wheel down advances and wheel up goes back using the same slide, one drawer per scroll gesture. Swipe up or press **Alt+ArrowUp** to open Evolution map. With three drawers, the switch accepts shorter upward swipes and opens the map for viewing during playback. Pause to edit the layout and appearance. A marked pagination dot and an accessible tooltip indicate an evolution selected or running on another page. Swipe left for the next drawer and right for the previous one. The order wraps and the physical directions stay the same in every language. Start on the drawer background, its switch or a simulation button. The selected Game of Life and Chi Flow buttons give preset browsing priority when available. Upward swipes open Evolution map on the switch or the settings of a simulation that supports the gesture. Vertical swipes elsewhere, drags started on the board or outside the drawer, and swipes while a dialog or overlay is open leave the drawer in place. Navigation changes visibility only: it never arms, pauses, restarts, steps or resets an evolution. Play/Pause and Step still control the selected evolution on any page. No automatic page jump occurs; the displayed page starts at one on each app load and is not saved.

Evolution map shows the enabled grids side by side on wide screens and stacked on mobile. The bottom-center navigation places are marked and cannot receive simulations. Geometry holds the five Patterns controls and Fibonacci by default. All enabled grids can exchange controls. If an ordinary simulation has moved into drawer three and Patterns is turned off, it is temporarily shown in a free place in the first two drawers. Re-enabling Patterns restores its saved location. Select a simulation and then a destination: occupied places swap, empty places receive the control, and selecting the source again cancels. Save applies the arrangement through the existing settings/profile persistence path; it survives reloads automatically per profile, without requiring Save to profile. Cancel/Escape/close discard the draft, and Reset to Default restores the default draft until saved. Arrangement edits never enter artwork history or recipes, and preserve the original DOM buttons, IDs, gestures and engine rules.

The **Reset** button at the top of Evolution map immediately resets simulation modes. Holding the central drawer navigation control for **600 ms** invokes the same action once, without switching pages on release. It resets only the simulation cycle choices across the drawers, including remembered icons; inactive simulations stay inactive and the selected simulation stays selected. Artwork, parameters, layout, page, Wind and non-simulation controls remain unchanged. The selected engine follows the existing single-mode reset behavior (including Breathe’s pause rule). The action is independent of the map’s layout draft: Cancel does not undo a mode reset, and saving an arrangement is a separate action. Macro loading/playback blocks the action. A short symbol highlight acknowledges the shortcut; reduced motion skips that animation.

Evolution map has Blue, Gold, Burgundy, Pine Green, Ink Violet and Warm Charcoal swatches under each drawer. Choices apply immediately and are saved for the browser, independently of the layout draft and profiles. **Reset to Default** restores and saves all three default drawer colors immediately. Playback uses Gold, including when an older profile contains a different playback color. Old resting theme values remain readable for compatible toolbar tint transitions.

Layouts use optional thirty-entry `evolutionSlots` settings preferences: each catalogue ID appears once, empty places are null, and indices 7/17/27 are reserved for navigation. New arrangements round-trip without moving any assignments. Older ten- and twenty-slot files remain readable: occupied navigation places are freed once, with displaced simulations moved into available places (page two preferred; a free place on page one is used if needed). The historical first-page lower row shifts into the approved new order during that migration. Already compatible layouts keep their exact positions. Ten- and twenty-slot files gain the legacy Patterns page after their original two pages, and reopening never repeats the migration. Missing Nudge is inserted into an available non-navigation place. Legacy Nudge directions still normalize to a single control. Invalid or duplicate assignments are rejected before applying settings. No new file field or version is introduced; saved preferences, profile loads and the map editor share the same validation.

### Undo and redo

Undo/Redo retains up to **20 artwork actions**. A standalone brush gesture is one action. During playback, the first painted sample of each new gesture checkpoints the simulation immediately before that stroke, without pausing or resetting its generation counter. Undo pauses the run and returns to the latest brush boundary, preserving earlier generations; further Undo can remove earlier segments. Redo restores the saved result. Each new Wind batch uses the same live history boundary at its first wave; overlapping waves in a single gesture still belong to the same batch. Pointer cancellation and unrelated controls finalize active gestures without adding a release tap.

Artwork Undo/Redo retains current personal **Brightness, Cracks, Resonance, DLA, Fibonacci and Patterns** preferences; their settings saves are not ordinary drawing-history actions. Runtime artwork state still follows snapshots. Explicit project loads and macro commands use recorded values. Other evolution settings retain their own history behavior. Saving a settings dialog is distinct from **Save to profile** for persistence across openings.

### Presets, cycle membership and Yours

Game of Life and Chi Flow have three configurable cycle positions, represented by the evolution icon with **zero, one or two stars**. Factory choices are profile-specific:

| Evolution | First position | Second position | Third position |
| --- | --- | --- | --- |
| Game of Life, profiles 1/2 | Yours, initially Paint 3 rules | Shuffle | Coral |
| Game of Life, profile 3 | Paint 1 | Shuffle | Coral |
| Chi Flow, profile 1 | Topography | Harmony | Ripples |
| Chi Flow, profile 2 | Harmony | Ripples | Alexis |
| Chi Flow, profile 3 | Electric | Harmony | Alexis |

The settings toolbar has three symbol buttons for the assigned cycle positions, followed by a reset dot. Opening retains the selected position. Choosing a preset or editing neighbor rules changes that position’s draft; selecting another position retains its pending edits. Save commits all three slots and the selected position; Cancel discards the entire draft. The reset dot explicitly restores all three default assignments while retaining the selected position; the main rule Reset edits the current slot. Last manual rules remain in the compatible Yours metadata.

The low-level Chi Flow fallback Yours → Ripples → Nova is not the fresh profile-1 cycle. Save to profile to retain session rule/cycle edits on reopening; dialog Save applies the working choices.

When Game of Life or Chi Flow is selected, swipe its button **right for the next preset** or **left for the previous preset**, wrapping at both ends. Physical directions stay the same in every language and in either simulation drawer. Swipes are inactive for unselected evolutions and during macro loading/playback. A completed swipe commits exactly the same three-slot snapshot as choosing that preset in settings and pressing Save: only the active shortcut changes, its zero/one/two-star position stays selected, the other shortcuts and Yours remain unchanged, and Game of Life retains its shared genetics and dead-color settings. A brief nonblocking label shows the localized preset name without shading the board or controls. On desktop, the label stays centered above the button (clamped only at screen edges), independently of pointer position or name length. Its native tooltip is suppressed during feedback and until the pointer leaves, while its accessible label stays current. Touch feedback retains its existing positioning and behavior.

Both the dialog and navigation read the preset buttons in DOM order, rather than constants insertion order. Game of Life begins Paint 3 → Paint 4 → Naive → Paint 1; Chi Flow follows Topography → Electric → Nova → Harmony → Zen → Wildfire → Ripples → Crystals → Alexis → Fluent. Reordering those buttons changes navigation as well. A retained named source identifies the current preset even when a profile supplies a different Chi Reach; otherwise matching rule values identify it. Unmatched custom rules go to the first preset on a right swipe or the last on a left swipe. Choosing a Chi preset applies its entire rule set, including its own Magnetic Reach, exactly like the dialog.

Paused swipes do not paint or advance a generation. During playback the new rules apply on the next generation without pausing, restarting or resetting the counter. The existing mode-change recording stores effective rules and generation tags, so playback does not depend on catalogue order; no new independent selection preference or recipe command is introduced. A settings Save with no further edits retains the committed choice; Cancel discards only subsequent dialog edits. Ordinary taps still cycle the three assigned shortcuts (Off only while paused), upward swipes open settings, and holds reset the cycle at 600 ms, then show the explanation at 1,200 ms total. With mode memory off, leaving and returning starts at shortcut one as before; when enabled it recalls the last selected shortcut. All edited shortcut assignments are retained. Dialog Save applies session choices; Save to profile is still required to retain simulation edits on reopening.

Settings/profiles saved by the earlier independent-selection experiment remain readable: their optional `evolutionSelections` rules are folded into the corresponding shortcut (saved profile position, or the current position for a settings import; standalone profiles without identity use the first position), preserving the other slots, Yours and unrelated preferences. Subsequent saves use ordinary shortcut snapshots. Existing recipe `presetBrowse` metadata is accepted as inert metadata; replay uses its recorded effective rules, so the removed gesture is not needed to play a journey.

### Technician settings and initialization

Open technicians from the gold control inside **WTF/help**, or swipe up at least 16 CSS pixels on the evolution-entry control while playback is paused. The menu opens with **Update** and **Simulation Mode Layout**, followed by **A/B Test**, **Display**, **Macro** and **Features**. Initialization, startup and branch links follow. Profiles and their Save action are at the bottom, with **Reset this profile** directly below them. The settings body uses compact 14px text and 15px setting headings; the page title remains 24px. Display preferences use one row each with 13px labels. Zoom and the Dimming control under Macro show their sliders beside the labels. The Bloom intensity slider and percentage appear between its label and switch. Sliders retain 44px touch height. Drawer color choices are in Evolution map. The Draw switch includes a description of brush stroke recording for macro playback. Native selects retain 16px text and existing touch targets. Startup preferences govern palette, sorting, board size, separators, fill, brush size/mode/color, symmetry and interface mode. They apply on a later opening, not by replacing the current drawing. Factory defaults and the opening-profile policy are documented under [Three settings profiles](#three-settings-profiles).

Hold either Go Dark or the evolution-entry control for **600 ms** to enter the simulation interface and initialize with the selected profile's initialization preferences. Continuing the hold performs no additional action. The factory initialization board is 249×249; brush sizes are 1/11/1 for profiles 1/2/3. The action removes separators, fills the board with current palette index zero (Go Dark), applies the initialization brush and starts a new recipe. Optional color and symmetry choices apply; if absent, color uses the final current palette entry and symmetry is retained. Cracks and Resonance runtime is cleared even when board size is unchanged. This changes the artwork; it is separate from deferred Startup preferences and from the Save modal's backed-up recipe reset.

Nudge's **Auto** timing is enabled for first use and factory profile Reset. It uses 200 ms between shifts for palettes up to 25 colors, 100 ms for 26–80 colors, and 30 ms for 81 or more. Switching palettes updates the interval during Play, and recipes record the resulting timing changes. Turning off Auto restores the last manual interval (35 ms initially). The manual slider covers 0–200 ms, where zero means one shift per available frame. The Auto selection and last manual interval survive reopening. Older V1 settings files that omit timing retain their 100 ms compatibility fallback, and existing recipes retain their recorded timing.

**Simulation Mode Layout** in the technician actions edits the mode assignments for Gravitational Sort, Geometric Flow, Circular Modes and Resonance. A new layout and the editor's Reset use the same family assignments and ordering as the standard controls. Previously saved or imported layouts retain their custom assignments, order and cycle membership. Use the four family icons to choose a list. The arrow beside a mode reveals the other three family icons as destinations. Older three-family layouts load with their saved assignments and a fresh Resonance family. Resonance starts with Interference, Heart, Crosshatch and Diagonals in its cycle, with Clouds available outside the cycle. Circular Empathy and Cosmological Empathy start under Circular Modes and can be reassigned like the other modes. The up/down buttons reorder modes in the cycle. Moving a mode removes it from the current list and keeps that family selected. Clear **In cycle** to move a mode to the icon area below the ordered cycle. Click its icon to append it to the end of the cycle. Modes outside the cycle remain available through their family's swipe-up settings, which also offer the selected mode's tuning when it has any.

**Try on the board** applies the draft and saves it in this browser across reloads. **Reset to defaults** restores the factory assignment, order and cycle membership in the draft. **Export** downloads the current draft as JSON. **Import** restores the entire draft from a layout file, which takes effect after applying. Existing layouts and macro recipes retain their underlying engine and rule identifiers, so changing a mode's family leaves a recording's behavior intact.

### Brightness, Breathe, Islands and DLA settings

Swipe/drag up on the **selected** evolution while paused or running. The gold swipe glow appears only when opening is available. Save commits the draft; Cancel, Escape and outside dismissal discard it. Reset restores application defaults in the draft and retains the selected mode. Tuning is included in supported project snapshots and settings exports; Save to profile retains session tuning on reopening. Opening or saving does not start playback. Live changes are recorded at their generation without restarting the run; Brightness preferences are retained across artwork Undo/Redo as described above.

| Evolution | Parameter | Range | Opening / Reset default |
| --- | --- | --- | --- |
| Brightness | Smoothing strength (Brightness mode) | 5–100% of the distance to the local average per generation | 10% |
| Brightness | Contrast strength (Contrast mode) | 1–100% of one palette-index step per generation | 10% |
| Breathe | Rate | 25–300% of the original rhythm | 100% |
| Breathe | Depth | 25–150% of the original brightness deviation | 100% |
| Islands | Copy attempts per generation | 1–50% of the board cell count | 5% |
| DLA | Particle steps per generation | 10–1,000 | 100 |

Brightness, Breathe and DLA also allow selection among their modes. Islands cycles Classic → Oil on water → Off while paused and alternates its active modes while running. The original leaf at 90% scale marks Classic; a water-drop icon marks Oil. Swipe up on Classic for activity and on Oil for presets, tension, buoyancy and mobility. Increasing Classic activity or DLA steps increases computational work as well as potential movement. See [Islands](#13-islands) for the copying rule and versioned replay state.

Brightness opening and Reset smoothing is 10%. Existing profile preferences without an explicit smoothing value migrate to 10%; explicitly saved values remain intact. Old imported settings and recipes use the original tuning values when absent (50% smoothing). Brightness/Breathe recipes retain mode and tuning; old `Mode:` records remain readable. Breathe's random rhythms and DLA's randomness are not made deterministic by recording tuning. This is an optional extension of the V1 settings format; compatibility defaults remain intact.

### Save, load and help

The Save modal distinguishes artwork, recipes and preferences:

| Export | Contents | Use |
| --- | --- | --- |
| Image / Moment (PNG) | Rendered image | Keep/share appearance |
| JSON / Idea | Board dimensions, palette identity/order, separator width, tile `k`/`v`/gold and supported optional evolution snapshots | Restore artwork |
| Macro / Journey (TXT) | `INIT_STATE` and recorded operations/timing | Replay the journey |
| Settings (TXT) | `FYI_SETTINGS_V1` and validated workspace preferences | Transfer configuration without replacing artwork |

**Load** identifies settings TXT by its header before parsing recipe TXT. Settings import validates the file, applies preferences and pauses the current simulation; Startup remains deferred and the board is not replaced. JSON restores artwork and clears Undo/Redo history. It is not a complete profile backup or an exact resumable checkpoint for every engine: DLA walkers and Turing chemical buffers, for example, are not serialized by `getCurrentState`. Browser preferences do not automatically save artwork.

**Reset recipe** requires confirmation, then first exports the existing journey as `backup_Intuition_Path_….txt`. Only after the share/download flow reports success does it clear the log and capture the current board as a new `INIT_STATE`. Cancelling native sharing or failing to initiate backup preserves the old log. The board is not cleared. A browser cannot verify the eventual operating-system save destination.

Export uses native file sharing when supported, with download behavior depending on the export path and browser. Finishing or dismissing the share sheet can close the Save modal. A loaded recipe offers macro play, an optional initial palette override and fullscreen presentation. Replay determinism is engine-specific; use JSON for a particular board and TXT for its operations. See [Recording and exports](#recording-and-exports) and [Rendering and image export](#rendering-and-image-export).

WTF/help groups guidance into Creation, Evolution and Tools. English is the primary interface language; Hebrew, Russian and Dutch are also supported. A separate interactive quick-start guide is available, and holding an evolution shows its explanation.

## Studio macro editing (MVP)

Studio establishes its document base before loading scripts and the player iframe. Directory routes work with or without a trailing slash, through explicit `index.html`, and under a subdirectory; export format checks and the video CTA must finish booting on all these routes. After the shared build, `tools/check-studio-startup.mjs` verifies static-host redirects, video readiness, actual computed/realtime encoding and editor loading, including a local standalone directory.

Studio has **Create video** and **Edit macro** tabs. The editor UI/model are imported only when Edit macro opens; its separate controlled-clock engine iframe is created only after choosing a file. No editor modules enter the application's imports or offline cache. Switching to video or hiding the page freezes the editing clock, including active simulations, brushes and Wind.

Load a journey TXT, play/pause, or use **Play to next safe start**. Gold timeline markers navigate automatically, restarting the source first when selecting an earlier point. The list groups brush/Wind gestures and renders 100 rows per page. **All actions**, **All starting points**, **Random · instant jump** and **Requires playback** filter the list before pagination, preserving original action numbers and navigation targets. Filters never change playback, the chosen start or the source file. Starts are before verified fresh simulation runs or idle creative actions whose next engine use is independent. A Pause followed by resuming the same session, active brush/Wind crossings, live-init resumptions and nonzero session cursors are excluded. Arrival performs a runtime check before enabling **Choose as new beginning**. No safe point means an explicit message, without enabling an arbitrary cut.

Independent full-fill Random commands (`--` / `Palette Randomized`) have an immediate **New Random start** button. Only paused points outside brush/Wind gestures with an independent continuation qualify; a resume requiring old internal buffers (for example Turing/DLA) is excluded. A paused full fill may restart a board-only engine such as Gravity using its recorded rules. SHUFFLE_COLORS never qualifies as a fresh Random fill. Jumping reconstructs board size, palette, order, separators and display effects from earlier metadata commands, skips all earlier simulations/drawing/random fills, performs a new Random fill, and pauses before the suffix. The preview explicitly labels that board as an example: exports retain the Random command and initialize an empty board/cleared engine session using existing checkpoint commands, so each playback re-randomizes rather than freezing the preview colors. The application logger, player and recipe grammar remain unchanged.

Choosing a start retains a small board preview and its original time. **Play from new beginning** previews the retained suffix; **Save as new macro** downloads an `_edited.txt` copy. **Change starting point** returns to the source. There is no end trim, action reordering or parameter editing. The original file is never modified. Random engines retain their existing nondeterminism limits; a new replay need not reproduce every stochastic pixel from a previous viewing.

Exports use only existing player commands: INIT_STATE for initial colors/palette/order, the already-supported legacy ISLANDS_INIT full-tile codec to retain working `v` and gold flags, Islands Off to clear its temporary checkpoint session, and HISTORY_SETTINGS plus the retained resolved commands. Startup HISTORY_SETTINGS precedes the full-board checkpoint so that its existing palette-override handling restores the user-selected opening palette; real later palette changes remain in the suffix. This checkpoint transport does not add an Islands animation. Older edited files with the exact legacy opening sequence expose **Save copy with starting palette fix** on import. This repairs only that opening order, preserving original timestamps, line endings and later palette changes; the original file is untouched. No application logger, player or recipe grammar changes are required. Undo/Redo are resolved by the existing parser before timeline grouping and cutting. Source actions are copied and timestamps rebased; the Studio-only boundary sentinel never appears in an exported file. Validate with `node --test tests/studio-macro-editor.test.mjs tests/studio-link.test.mjs` and, after a shared build, `tools/check-studio-macro-editor.mjs` (Playwright/Chromium environment variables are supported).

## Three settings profiles

Technicians offers three fixed settings profiles, each with an explicitly saved baseline and an in-session working draft. Switching profiles restores the current session draft. The **star means “different from this profile's factory defaults”**, not “unsaved”: saving a customized profile does not remove its star. Resetting or manually returning to equivalent defaults does. Stars on other profiles remain visible.

### Factory startup defaults

On a fresh installation, FYI opens profile 1 with luminance sorting, Small relative separators and a size-1 continuous brush. Previous profile-1 Medium defaults migrate once to Small; other separator values and profiles are retained. Choosing Medium again after that upgrade remains a personal setting. Random startup resolves a non-archived palette once per opening and avoids the previous random palette when storage works and another palette exists. The preference remains Random; recordings receive the resolved palette. Saved personal Startup choices take precedence. Module defaults in `startup-settings.js` are validation fallbacks, not the complete profile-1 opening configuration.

| Profile | Opening palette | Board / fill | Relative separators | Opening brush color | Interface / resting theme | Initialization brush |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Random active palette | 21×21 / random | Small | None | Creation / Gold | Size 1; final current entry, retain symmetry |
| 2 | Golden Midnight Extended | 11×11 / random | Small | Current palette index 0 | Simulation / Gold | Size 11; first entry, symmetry Off |
| 3 | Ancient 264 | 15×15 / random | None | Brightest by luminance | Simulation / Smoky turquoise | Size 1; rainbow, left/right reflection |

All three opening brush sizes are 1 and opening symmetry is Off. Opening uses Startup brush size/mode/symmetry instead of the last live brush; switching profiles within a session still restores their working choices. The separately configured **opening profile** defaults to 1, independent of the last profile selected during a session.

Chi Flow defaults to Topography → Harmony → Ripples in profile 1 and Harmony → Ripples → Alexis in profile 2, with each preset’s own reach. Profile 3 uses Electric → Harmony → Alexis at 400% Magnetic Reach. Existing factory-matching cycles in profiles 1 and 2 receive the new defaults on upgrade. Customized cycles retain their choices. Profile 3's first Game of Life slot is Paint 1. Profile 2 replaces Temperature and Outside in in its sort cycle with Folded Rainbow and Zigzag; profile 3 shares profile 1's sort cycle. Forward/Channel erosion acceleration defaults are I/V, III/V and IV/V for profiles 1/2/3. Both profile Reset and erosion-dialog Reset use the selected profile's factory erosion values.

### Saving, exporting and copying profiles

Only the active profile's dot opens its action panel, with four actions: **Save**, **Export settings TXT**, **Copy to another profile**, and **Load settings TXT**. Copy and Load request confirmation before replacing their target. Copy preserves the source and current selection. Invalid imports leave the profile unchanged. Profile Reset restores only the selected profile's application defaults and saved baseline; other profiles and the current drawing remain unchanged. Matching former defaults migrate once without replacing unrelated personal values.

Simulation rules, rule cycles and personal/source identities, Magnet anchor points, Nudge timing, evolution tuning, Game of Life genetics/dead color and brush shape survive reopening only after **Save to profile** or a confirmed import/copy. Other draft preferences, such as Startup and display settings, persist automatically. Per-map Resonance frequency/strength tables and toolbar layout are separate fields; `withSavedSessionPreferences` in `profile-state.js` defines exactly which fields revert to the saved baseline. Dialog Save applies a working preference; it is not the same as Save to profile.

Profiles contain settings, not drawings. Switching/importing applies preferences and pauses a run without replacing board pixels. Actions are blocked while a macro is loaded or playing. Clearing browser site data removes profiles; a storage failure leaves in-session operation available and reports that persistence is unavailable.

### Profile implementation and display preferences

`js/profile-state.js` validates and persists saved/draft pairs in `colorGridProfileDraftsV1`; `js/profile-controls.js` binds choices, stars and the action panel. Profiles and both settings TXT exporters retain Game of Life/Chi Flow cycle sources, personal rules and slot indices. The TXT also carries the enabled Gravity, Geometric Flow, Resonance and Circular Modes cycle entries, Magnet anchor points, per-mode Wind settings, Geometric Flow and Breathe visibility and the Remember Simulation Modes switch. Both file-loading routes restore these preferences. Older TXT files leave newly supported preferences unchanged when the fields are absent, and older profiles inherit the existing browser choices on first use. Artwork and remembered session modes stay out of settings files. `startup-profile.js` stores the independent opening choice. Old reverted experimental profile keys are not reused.

Capture runs after committed UI events and logged actions, and on page hide/visibility change; it does not poll or run in engine/render loops. Unsubmitted modal fields and board pixels do not enter a profile. Comparisons ignore object key order. Capture merges changes relative to the last runtime observation, keeping temporary replay rules out of drafts. Macro load suspends capture; completion/cancellation rebases the observation without saving replay values.

Play/Pause switches between the two appearance preferences without rewriting either preference or the artwork. Migrating a retired appearance keeps the rest of the profile or settings file intact. Interface zoom and language have separate device-local policies; see [Preferences and modal drafts](#preferences-and-modal-drafts).

## 1. Project structure

The code is modularized to separate logic, state, and UI:

* **`index.html`**: The application skeleton. It contains the Tailwind configuration, the main canvas, all UI buttons, and modal definitions. It loads the logic as a module via `js/app.js`.
* **`js/app.js`**: The core "orchestrator." It manages the global board state, animation loops (`gameLoop`, `animationLoop`), user input handling (Pointer Events), and the Undo/Redo history system.
* **`js/constants.js`**: Central repository for application constants. Includes default simulation rules, grid sizes, history limits, and palette grouping logic.
* **`js/colors.js`**: The color engine. It handles color space conversions (RGB/HEX/HSV) and provides advanced sorting algorithms (Luminance, Dark Rainbow, Temperature, etc.).
* **`js/dom-elements.js`**: A central `dom` object mapping all required HTML elements. This avoids repetitive DOM lookups and keeps the code clean.
* **`js/simulations.js`**: Re-exports several engines from `simulations/`; Islands, Cracks and Resonance are imported directly by `app.js`. It is not the complete engine registry.
* **`js/simulations/*.js`**: Engine implementations. Some return copied state; others deliberately mutate the current board or retain reusable buffers.
* **`js/ui-modals.js`**: Coordinates many modal windows and delegates to specialized dialog modules (Settings, Color Picker, Help) using Dependency Injection.
* **`js/i18n.js`**: English, Hebrew, Russian and Dutch translations. Update all four when changing interface text.
* **`js/data/palettes.js`**: Palette colors, stable original names, icons and archive flags.
* **`js/picker-gestures.js`**: Shared pointer gestures, hold stages, click suppression and picker glow.
* **`js/preset-cycle-editor.js`**: Three assigned shortcut drafts, preset/manual edits and Save/Cancel.
* **`js/preset-cycle-membership.js`**: Retained legacy membership helper.
* **`js/evolution-cycle-settings.js`**: Rule snapshot validation, storage and preset/Yours source identities.
* **`js/startup-settings.js`**, **`js/sim-init-settings.js`**, **`js/sort-cycle-settings.js`**: Validated startup, initialization and sorting-cycle preferences.
* **`js/profile-state.js`**, **`js/profile-controls.js`**, **`js/workspace-settings.js`**: Saved/draft profiles, configuration validation and settings TXT import/export.
* **`js/brush-footprint.js`**, **`js/brush-picker*.js`**: Footprint geometry and brush-picker controls/navigation.
* **`js/evolution-drawer*.js`**, **`js/*-settings*.js`**: Toolbar assignment and specialized preference/dialog logic.
* **`js/display-canvas.js`**, **`js/soft-bloom.js`**, **`js/smooth-rendering-settings.js`**: Display bitmap, Glow and smoothing.
* **`js/pwa.js`**, **`service-worker.js`**: Offline installation and explicit update flow.
* **`tests/*.test.mjs`**: Node regression tests; see the [app-only test selection](#app-only-node-tests). Nudge's engine and timing remain in `app.js`.

## 2. State management and rendering

### Board State (`boardState`)

The grid is represented as a 1D array of length `n * n`. Each tile object contains:
* `k`: The current color index from the active palette.
* `v`: A numeric palette coordinate used by several engines; brightness can retain fractional values. Turing chemical concentrations are held in separate buffers.
* `prevK`: The previous color index (used for smooth color interpolation/lerp).
* `animStart`: Timestamp of when the current color transition started.
* `isGold`: Marks a gold tile. Protection is engine-specific: several engines skip gold, Contours explicitly overwrites it, and some spatial modes move it. Do not assume universal immunity.

### Rendering and image export

`renderBoard` in `app.js` has two paths, independent of whether the creation or evolution controls are shown:

1. **Separated tiles (`separatorPx > 0`)** use individual `fillRect` calls over a black background.
2. **Zero-gap cached raster (`separatorPx === 0`)** writes cached `ImageData` at `n × n`, then scales the offscreen canvas to the display. `imageSmoothingEnabled` follows the rendering argument rather than always being false.

Screen smoothing defaults on, but zero-gap boards smaller than 149 remain crisp without changing that preference. `display-canvas.js` aligns the backing bitmap with `devicePixelRatio` while drawing coordinates remain CSS pixels; canvas dimensions are not reset each frame. `soft-bloom.js` adds display Glow without changing tile indices. Fresh factory Glow is enabled at 32%; old V1 files with omitted fields retain the legacy off/35% fallback.

PNG export renders **4096×4096** with a black frame, rather than capturing the controls. Export smoothing and Glow can be overridden without changing display preferences. Each opening of Save initializes them from effective screen smoothing and display Glow. Separated PNGs scale the gap width to match on-screen proportions without changing stored board values.

### Artwork, runtime and preferences

`getCurrentState` supplies artwork/history/project snapshots: board dimensions, palette identity, order, resolved separator width, tile `k`/`v`/gold and supported evolution fields. It is not a copy of every runtime object or preference. Turing chemical buffers and DLA walkers are not included. Islands, Cracks and Resonance retain their versioned runtime snapshots when relevant.

Profiles and settings TXT represent configuration separately. Replay temporarily supplies recorded rules/runtime without making those values user preferences. Manual history retains personal Brightness, Cracks and Resonance preferences while restoring their artwork/runtime state. Keep these lifetimes distinct when extending exports or history.

## 3. Color engine and palettes

### Color Mathematics (`js/colors.js`)

This module strictly handles "pure" functional color processing. It calculates Luminance, Hue, and HSV directly from Hex strings without touching the DOM.
* **Advanced Sorting Algorithms:** The `sortColorsArray` function powers the creative visual modes. Beyond simple luminance, it calculates complex arrays:
    * `dark-rainbow`: Splits colors by saturation and groups darks/lights, sorting the colorful mid-tones by Hue buckets.
    * `temperature`: Compares the Red and Blue channels to map colors from "warmest" to "coolest".
    * `zen-void`: Sorts by RGB distance from the average palette color.
    * `outside-in`: Places dark colors at both ends and lighter colors toward the center.

### Sorting selection and order

The sort modal lets the user enable methods, arrange their tap-cycle order and reset it to defaults. At least one method remains enabled. With one enabled method, another tap selects that same method; this is expected. `sort-cycle-settings.js` normalizes obsolete/duplicate IDs and stores the selection.

| Method ID | Ordering |
| --- | --- |
| `luminance` | Dark to bright by luminance |
| `reversed` | Bright to dark by luminance |
| `dark-rainbow` | Neutral darks, hue-bucketed colors, then neutral lights |
| `center-out` | Low luminance at the center, alternating outward |
| `outside-in` | Low luminance at both ends, alternating inward |
| `rainbow-fold` | Outside-in arrangement of Dark Rainbow order |
| `temperature` | Warm to cool by red-minus-blue, with luminance tie-breaking |
| `hue` | Hue, with luminance tie-breaking |
| `zig-zag` | Rearranges the two halves of reversed luminance order |
| `zen-void` | RGB distance from the palette's average color, near to far |

The default tap cycle for profiles 1 and 3 is luminance → dark-rainbow → reversed → center-out → temperature → outside-in. Additional methods are available through the modal; Waves/Bioms are no longer available. `SORT_MODES` in `colors.js` is the actual registry, and sorting icons also have corresponding SVG definitions in `index.html`.

### Palette Data Structure (`js/data/palettes.js`)

Palettes are stored as static JSON-like objects in js/data/palettes.js.

Palette Structure:

```js
{
    originalName: "Golden Hour", // Stable source identity; display name is derived
    emoji: "🌅",           // Fallback icon
    colors: [              // Array of Hex strings
        "#2b2b2b",
        "#f5a25d",
        "#ffd700"
    ],
    isArchived: false      // true routes this palette to Basement
}
```

Auto-Grouping:
You do not need to manually assign a palette to a UI group (Origin, Expansion, Resonance). In constants.js, the PALETTE_GROUPS constant automatically categorizes palettes based on their colors.length. Groups are Origin (up to 25 colors), Expansion (26–80), Resonance (81+) and Basement (archived). Within each group, palettes are sorted by color count; equal counts retain source order. The tap cycle stays within the current group.

Keep `originalName` when adding a palette. Palette icons use `iconHTML` for SVG or an emoji fallback. Display names can be translated while `originalName` preserves identity. Some older JSON/macro data uses array indices, so reordering palette data can affect compatibility; there is no separate persistent palette ID.

Each built-in palette has one darkest Luminance entry. Where gradient rounding produced duplicate darkest entries, the original color stays at its first source position and the other entries use nearby distinct shades.

Eternal Gems is in Resonance. It extends the original Gems with 200 additional shades across the same five color families. New palettes belong at the end of the source array to keep recorded indices stable.

## 4. UI, localization and modals

### Internationalization (`js/i18n.js`)

The application uses a custom, lightweight i18n engine.
* **The Dictionary:** `translations` holds localized strings; some legacy labels/fallbacks remain in HTML. Use `getText` or the existing `data-debug-text` bindings for new text and provide all four languages.
* **Adding New Languages:** To add a language, update the `translations` dictionary with the new locale code (e.g., `es` for Spanish) and update the available-language registry returned by `getAvailableLangs()`. Always use `getText('key')` in the JS logic.

### Modal Management & Dependency Injection (`js/ui-modals.js`)

Because `app.js` controls the core state, importing it directly into `ui-modals.js` would create a circular dependency.
* **The Solution:** When `app.js` initializes, it bundles necessary state getters and action callbacks into a `contextForModals` object. `initializeModals(context)` receives this context, allowing the UI modals to safely read the board size, update rules, and trigger actions.

Adding a New Settings Modal:
HTML: Define the modal or dialog in `index.html`, using the appropriate existing visibility and focus lifecycle.

DOM Setup: Map the buttons and containers in dom-elements.js.

UI Setup: In `ui-modals.js`, connect an opener/closer to the injected context. Use `modal-visible` for overlays that already follow that transition pattern; native dialogs use their own lifecycle.

Save Logic: When the user clicks "Save" inside the modal, read the slider/button values, update the respective rule object via a setter provided in the context, and close the modal.

### Help, accessibility and layout

Settings windows that previously focused a slider or selected option on entry now focus their title: Cracks, Nudge, Contours, Resonance, Wind, erosion, evolution tuning, sorting, separator settings and the Evolution map. Their controls retain keyboard focus indicators and normal Tab navigation. Picker navigation and confirmation dialogs keep their dedicated focus behavior.

English, Hebrew, Russian and Dutch have localized labels, with RTL handling in relevant dialogs. `quick-start.js` implements a separate interactive guide; `evolution-explanation.js` shows held-evolution explanations. Buttons/selectors use accessible names and pressed/selected states. Several dialogs restore focus, handle Escape and provide keyboard navigation; the brush picker traps Tab at its boundary. Help/palette tabs support directional keys with RTL handling. This does not establish complete keyboard-only canvas drawing or audited accessibility compliance.

Interface size is a device-local **70–120%** preference, default **100%**, outside profiles/history/recipes. `updateLayout` adapts to viewport dimensions and control height; fullscreen macro presentation uses its own sizing. Supported transitions and Wind honor reduced motion. The current viewport and input handlers suppress browser pinch/double-tap zoom; interface sizing is a separate control, not evidence of unrestricted browser zoom support.

Breathe's Solo/Group strokes and DLA's Genetics/No genetics node fills use bright gold only while their button is selected (`simulation-active`). An inactive remembered mode keeps its symbol and uses the drawer’s gold ink at rest or muted gold during playback, including after a completed cycle or handoff to another evolution. `tools/check-drawer-button-colors.mjs` verifies both controls with mode memory on/off, all three themes, desktop and touch.

### Preferences and modal drafts

Preferences use `localStorage`, with validation and defaults when stored data is invalid or unavailable. They are independent from explicit JSON/TXT creation exports.

| Preference | Implementation | Storage key |
| --- | --- | --- |
| Startup | `startup-settings.js` | `colorGridStartup` |
| Initialization hold | `sim-init-settings.js` | `colorGridSimulationInit` |
| Selected sorting methods and order | `sort-cycle-settings.js` | `colorGridSortCycle` |
| Game of Life rule slots and personal/source metadata | `evolution-cycle-settings.js`, `app.js` | `colorGridGolCycleMembership`, `colorGridGolCycleMembershipIdentity` |
| Chi Flow rule slots and personal/source metadata | Same modules | `colorGridChiCycleMembership`, `colorGridChiCycleMembershipIdentity` |
| Nudge timing | `app.js` | `colorGridNudge` |

These compatibility storage keys do not override the profile saved/session policy. Not every default is in `constants.js`: startup/init defaults have dedicated modules, and Nudge's interval remains in `app.js`. Default rule arrays and both preset registries are in `constants.js`.

`preset-cycle-editor.js` edits a modal-local copy of the three assigned rule snapshots. Preset/manual edits belong to the selected slot, and Save uses the existing recording API. Cancel leaves runtime rules untouched. `migrateEvolutionSelections` is a reader-only bridge for settings exported by the removed horizontal-swipe feature; it folds each saved choice into the appropriate slot before import, without reintroducing independent active choices.

Different modals use dialogs, visibility classes or inline display state. Follow the existing modal's lifecycle rather than applying one universal close/open recipe. Dependency-injected getters/setters from `initializeModals(context)` keep UI modules from importing `app.js`.

| Data | Lifetime / destination |
| --- | --- |
| Artwork / Undo stack | In memory; explicit PNG/JSON/recipe exports |
| Profile saved baseline | `colorGridProfileDraftsV1`; explicit Save/import/copy |
| Simulation rules/cycles/tuning, Nudge timing, genetics/dead color, Magnet anchor points, brush shape | Working profile session; unsaved values revert on reopening |
| Other profile draft preferences | Automatically persisted according to `profile-state.js` |
| Opening profile | `colorGridStartupProfile`; independent of last-used profile |
| Workspace settings export | `FYI_SETTINGS_V1`; persisted compatibility copy in `colorGridWorkspaceSettings` |
| Wind settings | Profile and settings TXT; tool activation is temporary |
| Interface zoom | `colorGridInterfaceZoom`; device-local |
| Language | `userLanguage` |
| Replay overrides | Temporary; must not become profile preferences |

## 5. Simulation integration

Execution is controlled by the `armedSimulation` variable. When active, `togglePlayPauseLife()` starts the `gameLoop()`. Inside the `gameLoop`, a `switch(armedSimulation)` statement dispatches to the re-exported engines or directly imported engine wrappers and updates the `boardState`.

### Adding an evolution

1.  **Logic (for example, a new `js/simulations/chaos.js` file)**: Define an engine with explicit board/rule inputs and document whether it copies or mutates its board, and whether it keeps auxiliary state.
2.  **Import/export:** Wire the engine through `js/simulations.js` or an explicit import, following the relevant stateful-engine pattern.
3.  **Constants (`js/constants.js`)**: Define default rules: `export const defaultChaosRules = { ... };`.
4.  **UI (`index.html` & `dom-elements.js`)**: Add a button `<button id="btnChaos" ...>` and reference it in the `dom` object.
5.  **Wiring (`app.js`)**: Initialize rules, include the button in simulation reset lists, and add the click Event Listener.
6.  **Loop Integration (`app.js`)**: Add dispatch to both `gameLoop` and `stepForward`, unless it is a rendering-only animation like Breathe.
7.  **Toolbar:** Register the control in `evolution-drawer-settings.js` where appropriate and preserve unique slot assignments.
8.  **Compatibility:** Add rule recording/replay, settings/gesture wiring where relevant, four-language text and focused regression coverage.

## 6. Evolution engines

### Experimental simulation visibility

Technicians has independent Geometric Flow, Breathe, Fibonacci and Patterns switches. Geometric Flow and Fibonacci default to visible, and Breathe defaults to hidden. Existing explicit visibility preferences are retained. Patterns starts on at every load, and switching it off only affects the current session. Enabling one reveals its assigned toolbar place and map entry. Living network is always available, including in browsers with an old Off preference. The circular modes button is always available. Hidden simulation places remain reserved in the map. Turning off one of these simulations while it is selected pauses and deselects it without changing the artwork. The switches are unavailable while a recipe is loaded or playing. Existing projects, history and recipes retain engine support.

Geometric Flow, Breathe and Fibonacci choices are saved in the browser and included in profile settings TXT. Profile Reset restores their default visibility. Patterns remains a session choice. Storage failures retain session choices. `js/experimental-simulations.js` owns the exposure registry, visibility defaults and technician controls; the drawer consumes one visibility predicate. Removing an exposure entry/control is centralized here; removing an engine still requires its explicit app and compatibility integration to be considered.

### Living network

Living network (`network`, `btnNetwork`) grows new source-colored threads from the current artwork, rather than sorting or conserving the input pigments. For a clear starting point, draw several separated colored patches on a mostly uniform board, select Network at the top-left of drawer two, then Play. Swipe up opens three **Background color** choices plus **Growth speed**, **Branching** and **Thread persistence** (65%, 40%, 75%). The shared tap/off, mode-reset/help holds, profile drafts and Save/Cancel/Reset behaviors apply. Growth 0 freezes growth and trail aging.

`js/simulations/network.js` version 1 is a deterministic artistic growth model, not a biological or fluid solver. **Darkest by Luminance** is the background default for both modes in fresh preferences and dialog Reset. Explicit saved choices remain intact. **First in current order** follows rank zero whenever the palette is reordered in Palette order mode. **Calculated** identifies the most frequent non-gold color at initialization (ties choose the first current rank), then retains that color while growing. **Darkest by Luminance** resolves the actual darkest color independently of the active order, using original-palette ties as in Magnet/Game of Life. Switching back to Calculated recomputes the visible-board majority at the next generation. Save changes the draft rules without clearing the artwork or restarting the running session. Existing trails keep their recorded underlying colors. It scans the live non-generated drawing into connected patches and samples at most 96 boundary sources in a 17×17 spatial grid. Up to 128 moving tips seek other patches, fork and prefer reinforced routes. Higher sorted ranks attract more strongly; the bottom 15% can repel nearby tips. Target diversity and a spatial bend field prevent all threads taking one straight shortest route. Changing sort remaps pigment identities and changes the steering; new drawing is read every generation. Threads use their origin's palette color, retaining established colors where routes meet; there is no RGB blending.

The toolbar now cycles **Spatial → Palette order → Off** while paused, and alternates the two modes while running without resetting the generation counter or runtime. Fresh human selection and mode-reset hold start at Spatial; session mode memory can recall Palette order. Spatial uses two curved threads and Palette order uses one. These distinct icons also appear in Evolution map, explanations and macro activity. Both modes share Growth, Branching and Thread persistence. The settings dialog has mode buttons with draft Save/Cancel; Reset retains the draft mode.

New sessions record `transitionVersion: 1`. A change of mode does not launch a new-source burst. After the first change, live source representatives remain pinned while their original pixel still belongs to a non-generated foreground patch and retains its pigment. Changing the sampling score alone therefore cannot replace a source or trigger delayed births on later generations. Real painting/recoloring/removal still goes through source lifecycle checks; regular timed launches, branching, speed and trail aging are unchanged. The last processed `sourceMode` and optional `stableSources` flag are checkpoint state, so switching with Growth at zero and cold replay follow the same transition behavior. Historical checkpoints without the optional version retain their recorded engine behavior. Fresh runs that never switch retain their original trajectories.

Spatial is stored as optional `rules.network.mode: "spatial"`; omitted mode retains the original palette behavior. It samples boundary representatives by stable position instead of palette rank, and steers without rank-based attraction or repulsion. Target scores combine distance and heading with a bounded patch-size preference and a penalty for existing trail contacts and incoming tips; these connectivity measures are derived each generation, rather than added to saved state. The same reinforced-route following, branching, source colors and trail aging apply. Its background is Calculated (most frequent non-gold visible color at entry, ties resolved by stable color value) or Darkest by Luminance. First in current order is disabled in Spatial and its stored preference falls back to Calculated there. The chosen background pigment survives palette sorting. Runtime `mode: "spatial"` retains this entry context across cold checkpoints; returning to Palette order restores the chosen background policy. Sorting a palette while preserving visible colors therefore leaves Spatial geometry and growth unchanged. Replacing the palette or painting still changes the artwork it reads. Existing recipes and checkpoints without a mode keep their original behavior.

Generated trails reinforce with traffic, can thicken by a cell and recede by restoring their recorded underlying pigment when unvisited. Sparse source artwork and all gold cells stay protected. With artwork covering over 70% of the board, trails may also paint over non-source foreground cells to remain visible; their underlying color is retained for later restoration. Brush overwrites replace trail ownership. The engine mutates cells in place and never moves gold. Resource bounds are 128 tips, 96 sources and 12,000 painted trail cells. Full-board scans and scratch queues/maps are derived; no clock or ambient RNG drives growth.

New Network sessions record `growthVersion: 2` in their runtime checkpoint. They paint every crossed cell during a tip's movement, preventing gaps at high Growth speed, and retire old tips when their sampled source is erased, recolored or replaced by a different patch in the same spatial bucket. A newly observed replacement patch launches its own tips. Trail aging and recession are unchanged. Checkpoints without this field retain the original growth behavior for compatible recipe/project continuation.

The bounded versioned state records tips, source representatives, frame/IDs, palette identities and sparse trails with their underlying colors and strengths. JSON artwork, Undo/Redo, live rule changes, PLAY/STEP and history replay retain that state for cold continuation. Optional `rules.network` stores preferences without changing old V1 defaults. The UI preference default (`DEFAULT_NETWORK_PREFERENCES`) uses `mode: "spatial"` and `backgroundMode: "luminance"`; existing explicit selections remain intact. Numeric-only legacy rules still mean Calculated and remain explicitly persisted when chosen, while a missing Network preference uses the new UI default. Engine rule snapshots without a background field retain the old calculated behavior; no recording version changes. The new toolbar control fills a free non-navigation place in old layouts without moving saved assignments. Resizing starts a new network from the resized visible artwork; its Undo restores the old checkpoint. Go Dark clears it with the board.

### Oil on water

Oil on water is the second Islands mode. The drop-over-water icon marks it in the toolbar and its settings. Older files with the standalone `oil` simulation ID still play with their recorded rules and checkpoints. Importing a saved Evolution map clears the retired Oil slot and preserves the other assignments. It is an artistic conservative lattice model of immiscible pigments, separate from Color Vortices. It groups current palette ranks into four contiguous bands. Whole tiles exchange at interfaces (local movement plus diffusion between boundary sites) only when the change in Gaussian-weighted interfacial energy within three cells plus buoyancy is nonpositive. Same-band tiles do not swap. This favors coarser rounded domains and coalescence/coarsening; it does not promise perfectly circular droplets, continued motion, or an exact physical fluid simulation. Diffusion can transfer pigment between separated drops; it does not simulate resolved liquid flowing through each intervening cell. The board has closed edges and gold cells stay fixed, and every pigment and tile metadata value is preserved. The engine rereads the board each generation, so live painting and palette reordering immediately affect the groups and movement.

Swipe up opens **Surface tension**, **Buoyancy**, and **Mobility**, defaulting to 80%, 20%, and 70%. The dialog also offers Balanced, Quiet droplets, Slow pearls, Floating drops and Restless surface presets, each with a localized explanation. Surface tension weights the tendency to shorten interfaces; buoyancy favors higher sorted ranks moving up; mobility controls how many exchanges are attempted (0 freezes pigment transport). Draft Save/Cancel/Reset follows the Color Vortices dialog. Settings use the existing optional profile `rules.oil` field, including values saved through the former standalone control.

`js/simulations/oil.js` version 1 uses deterministic frame/index-based proposals and a small `{oilVersion,n,frame}` checkpoint, with reusable derived phase/visited buffers and Gaussian neighborhood fields. Separable convolution builds those fields once per generation; each accepted swap updates its affected neighborhoods. It mutates the input board by whole-tile swaps. JSON, history, new recipes and live rule changes restore the checkpoint and rules together. No clock or ambient RNG drives the engine. Tests cover conservative coarsening, gold, live edits/sorting, cold resume, old layouts/preferences, and native controls/painting/replay.

The Color Vortices symbol appears in the Evolution map and macro activity. Macro activity uses the droplet for older standalone Oil recordings. Internal IDs and simulation rules are unchanged. Both fluid dialogs show the active preset, or Custom after unmatched manual edits. Preset selection updates the draft sliders without resetting the board, starting playback or applying changes before Save. Cancel discards the draft. Reset selects Whirlpools for Color Vortices and Balanced for Oil. Numeric rules remain the only persisted/recorded representation; no new profile keys, engine versions or macro commands are introduced. The five cards and explanations are localized in all four languages. `js/fluid-presets.js` owns the parameter recipes and shared picker UI.

### Circular modes

The default cycle is **Turbine 2 → Color Vortices → Turbine**. Circle (π), Experiment A (a) and Tornado can be selected directly in the Circular Modes dialog or added to the cycle. Reset to Default restores the default checkboxes in the draft, and Save applies the membership and any mode selected in the dialog. During playback the cycle skips Off. Turbine 2 uses fixed 60% Strength and Circle ignores Strength. Swipe up on Color Vortices to adjust its flow. Swipe up on Turbine 2, Turbine, Experiment A, Circle (π) or Tornado to open the Circular Modes list. Keep at least one of these modes enabled so the list remains accessible. Save remembers the selection in this browser. The current mode stays active until the next tap if you uncheck it. Switching engines continues playback on the current board and records a new run boundary. Mode IDs in existing recordings stay tied to their original engines.

#### Color Vortices

Color Vortices (`ink`, `btnInk`, formerly Ink in fluid) uses a hand-drawn tornado symbol in the toolbar and settings. The existing colors on the board stretch and curl into vortices, and new strokes feed the motion. Swipe up opens Flow, Swirl and Viscosity (Whirlpools defaults 75%, 100%, 15%). Five explained presets—Balanced, Gentle current, Whirlpools, Rising pigments and Thick ink—set these same numeric parameters. Draft Cancel/Escape discards changes; Reset restores Whirlpools; Save applies during playback and persists through the existing profile path. A small downward arrow marks Tornado. Holding the circular modes button resets the selection to the first enabled mode.

`js/simulations/ink.js` version 1 derives density from the live palette ranks every generation. A velocity grid of at most 33×33 cells supplies buoyancy, curl, momentum advection, viscosity and approximate pressure projection; bilinear sampling drives deterministic whole-tile exchanges. This is an artistic fluid approximation, not an exact physical fluid solver. Sorting changes density and mobility, and live brush strokes inject new momentum. Pigment counts, tile metadata and protected gold cells survive each generation; the engine does not generate replacement colors. Flow 0 stops pigment transport.

Versioned checkpoints retain frame, velocity and previous density. JSON artwork, Undo/Redo, PLAY/STEP/live rule changes and history settings carry this state, so cold replay includes momentum rather than restarting from a still image. Color Vortices history restores the captured rules together with the flow state. The deterministic engine uses no clock or random-number generator. Old artwork and profiles without Color Vortices remain valid; optional nondefault `rules.ink` stores preferences, and older layouts gain Color Vortices in a free non-navigation place without moving existing assignments. The default is the bottom-left position on page two.


Engine contracts differ. Game of Life, Chi Flow, erosion, contours and brightness create copied board data. Gravity, magnet and spiral generally swap or update tiles in place. Islands updates cells in place; Resonance swaps pigment values in place, while Cracks returns updated artwork and versioned growth state. Turing retains chemical buffers; DLA retains crystal and walker state. Treat allocation, caches and gold handling as part of each engine's contract.

### Fibonacci and Patterns

Fibonacci starts at the board center and lets recruited cells advance one position from their own current palette color per generation. The spiral adds one adjacent cell at random, then attaches Fibonacci squares one strip at a time. Strips wrap across board edges and can grow past the board width in geometric space until every cell has joined.

- **Penrose Crystal** grows from the center along a fivefold Penrose pattern. Two types of rhombi come from subdividing triangles using the golden ratio. A growing front activates the existing pixels, then edges and the two kinds of faces advance their current palette colors on different schedules. Painting during playback changes the pigment the next generation advances. The pattern never redraws the board from a fixed image.
- **Pinwheel Tiles** divides 1:2 right triangles into five similar triangles at each level. Faces of different orientations advance their colors at different rates. Growth Speed defaults to 25%, Tile Size to Large and Edge Emphasis to 75%.
- **Octagonal Crystal** uses the dual of four line families at 45-degree angles to arrange squares and rhombi in an aperiodic pattern. Growth Speed defaults to 25% and Tile Size to Large.
- **Tangent Circles** opens with three mutually tangent circles which appear in ascending radius order (30, 55 and 75 relative to the previous opening radius of 100). Each expands from its center. Once the neighbors of a gap have grown, the largest ready gaps get their next circle first. Tiny circles arrive in waves after the medium circles have developed. A second enclosure reaches all four corners and circles also grow into gaps near the edges. Gaps below the minimum radius retain their artwork colors. Already-grown circles continue to advance their colors. A new selection rotates and shifts the seeded layout. Pause and Play resume the current growth. Artwork and recipes record the layout seed and growth progress. Older Tangent Circles checkpoints replay with their original packing and timing. The settings default to Auto growth (50% in manual mode), Minimum Circle Size Small and Edge Emphasis 200%.
- **Voronoi Cells** starts with scattered sites. Each logged brush sample can add a site, which changes nearby cell boundaries. The last 32 painted sites are retained, with nearby repeated samples ignored. Growth Speed defaults to 25% and Seed Density to Low.
Fibonacci's cycle starts with **Recursive Spirals**, then **New Spiral** and **Branching Spirals**. Off remains available while paused.

- **Recursive Spirals** lets the main spiral establish its shape before branching. Completing a Fibonacci square of side 21, 34 or 55 can start a smaller spiral just outside a corner. Smaller spirals can branch at the same milestones when there is room, with at most four growing spirals at once and twelve offshoots per round. On a 249×249 board this starts while most of the board is untouched. Very small or crowded boards may skip a branch. Recruited cells keep advancing with Color Advance, including on completed offshoots, and shared cells advance at most once per generation. Once the first round fills the board, its cells stay active as new spirals start. Background patches ease into a staggered pace of two color advances per three generations at 100% Color Advance, while new spiral areas continue at full speed. Overlapping areas still advance at most once per generation. New checkpoints record this transition, while earlier Recursive Spirals checkpoints retain their original strip-by-strip handoff.
- **New Spiral** starts again at the final recruited cell once the board is full. The previous spiral remains fully active until the new one covers at least 5% of the board, then retires strip by strip. Cells shared by both rounds advance once per generation.
- **Branching Spirals** starts with one spiral. Once it fills the board, the next two start from the last recruited cell and the golden-section point (about 62% of the recruitment path). The second starts four generations later and grows in the opposite initial direction. The outgoing spirals keep advancing colors until both new spirals cover at least 5% of the board each, then retire strip by strip. Each round has at most two new spirals, and shared cells advance at most once per generation. The former Continuous mode remains readable in existing recipes and artwork.

Swipe up on the selected Fibonacci or Patterns button to open its settings. Patterns shows each setting’s name and value beside its slider controls, with presets and actions where available. **Color Advance** is shared by the spirals and all five patterns. It sets the chance that each group of up to 2×2 neighboring cells advances each generation, from 90% to 100% in steps of 1. At the default 95%, some groups hold their color briefly. At 100%, every cell eligible for a color advance that generation advances. Saving changes the chance without restarting growth and remembers it in the browser. Saved settings below 90% move up to 90%. Recorded checkpoints keep their original chance for replay.

**Recursive Spirals** alone offers **First branch** (13, 21 or 34, default 21), **Growing spirals** (2–6 at once including the main spiral, default 4), and **Background pace** (33%, 67% or 100% of the active spiral cadence, default 67%). The first-branch choice moves the three consecutive Fibonacci milestones together. Once a round has begun branching, its current geometry stays in place and the next round uses the new geometry. Background pace applies on the next generation. Settings are saved with the current profile and in settings TXT, and checkpoints retain both the saved choice and any geometry still in use for the current round.

All five patterns default to **Auto** for **Growth Speed**. Auto uses 10% for palettes up to 25 colors, 25% for 26–80 colors, and 100% for 81 or more, including archived palettes. Changing the palette changes the next growth increment without restarting the front. Turn off Auto to edit the remembered manual speed (25–200%). Auto and the manual value are saved independently for each pattern, and Reset to Default enables Auto again. Recipes with Auto use the recorded palette size to resolve speed, including when playback starts with a different display palette. Existing recipes keep their recorded fixed speeds.

On Penrose Crystal, the same dialog also offers **Tile Size** (Small, Medium or Large), and **Edge Emphasis** (0–200%). Fine Grain is the default for new profiles and Reset to Default. The presets at the top set manual speed, tile size and edge emphasis together, retaining the current Auto choice: Classic uses 100% / Medium / 100%, Fine Grain uses 25% / Small / 0%, Bold Edges uses 25% / Large / 200%, and Soft Facets uses 25% / Large / 50%. They edit the draft, leave the shared Color Advance slider intact, and can be refined manually before Save. Speed affects the rate of the existing front, tile size changes the density of the pattern, and edge emphasis sets how wide the fast-changing border is. Save applies the settings while paused or running. It keeps the current pigments and growth progress. Cancel discards the draft. Crystal settings persist with profile settings, export in the settings TXT, and are captured with the current front in artwork and recipe checkpoints. Older crystal checkpoints without tuning values use Classic. The other four patterns each store their own Growth Speed, Edge Emphasis and scale (Tile Size, Minimum Circle Size or Seed Density). Save applies the new values to the active map without resetting the growth front. Map settings travel through settings TXT and replay records keep the front, settings and Voronoi sites.

Go Dark clears the board and restarts growth in the selected Fibonacci spiral or pattern, including during playback. New clear events record this choice; older recipes keep their original reset behavior. Undo/Redo restores the recorded runtime when present. A board-only snapshot starts fresh growth in the currently selected mode. Remember Simulation Modes recalls the selected mode after a live handoff and starts a new run on the current artwork. Switching modes keeps the current colors and the primary spiral. Switching back to New Spiral resumes its single-spiral handoff. Protected gold cells keep their colors. Artwork, Undo/Redo and new recipes retain the mode, origin, orientation, growth cursor and random state, including the outgoing spirals during a handoff, the crystal growth frame and painted Voronoi sites. Manual Undo/Redo uses the current Color Advance and pattern settings for the restored mode. Artwork files and macros use the values recorded in their checkpoints. Version 7 recipes and artwork keep their original handoff timing. Versions older than 7 are unsupported.

### 1. Breathe (Animation Engine)

**File:** `js/simulations/breathe.js`

Unlike other simulations that update discrete states per generation, `Breathe` operates directly inside the `animationLoop` to manipulate pixel brightness dynamically.

* **Mathematical Model:** Solo/Group use a continuous sine wave (`Math.sin()`) and elapsed animation time to calculate a luminosity multiplier; random modes use changing independent pulse rhythms.
* **Modes (`breatheEvoMode`):**
    * `solo`: Each tile pulses individually. The sine wave's phase is offset by an initial `startDelay` assigned when playback starts.
    * `group`: A synchronized organic pulse. The sine phase is offset by the tile's current color index (`tileData.k * 0.8`), causing adjacent colors to breathe in localized "waves".
    * `random-cell`: Each cell has an independent changing pulse rhythm.
    * `random-color`: Cells with the same palette index share a changing rhythm.
* **Rendering:** `getBreatheBrightnessFactor()` and random pulse sessions leave underlying color indices unchanged. Gold is not dimmed. Rate and Depth scale the effect.

The button cycles Solo → Group → Random cell → Random color → Off. Changing its mode with the button pauses it. Single step is unavailable. Random pulse sessions are recreated on Play and are not deterministic recipe state.

### 2. Brightness Evolution & Contrast

The inactive toolbar icon uses the selected simulation theme color for both modes. Gold (Brightness) and the split gradient (Contrast) indicate a selected simulation only; remembering or previewing a mode does not highlight the button.

**File:** `js/simulations/brightness.js`

These models simulate cellular smoothing and contrasting by treating the color index (`v`) as a continuous float representing "brightness".

* **Brightness Evolution (Smoothing):**
    * Calculates the average `v` over the valid 3×3 neighborhood, including the cell itself and excluding gold tiles.
    * Smooths the current cell's value towards the local average using configurable `smoothingFactor` (opening/Reset default 0.1; legacy recordings without tuning retain 0.5).
    * Mathematically mimics a blur or diffusion effect over time.
* **Contrast Generation (Sharpening):**
    * Calculates the valid neighboring average excluding the center and gold tiles.
    * Inverses the smoothing logic: If a cell is *brighter* than its neighbors, it adds configurable `strength` (default 0.1) to become brighter. If *darker*, it subtracts to become darker.
    * Mathematically mimics an unsharp mask or localized edge-enhancement.
* **Clamping:** Both simulations strictly clamp the resulting float (`newV`) between 0 and `maxIndex` before rounding it back into an integer `k` for rendering.

These values are palette ranks, not independently recomputed luminance.

Brightness/Contrast settings are session preferences rather than drawing-history actions. Saving their sliders or mode while paused adds no drawing Undo entry; ordinary Undo/Redo retains the current brightness and contrast values and mode, even across older strokes. Recipe history checkpoints include the retained values. Explicit project loading and macro history still use recorded settings, including legacy defaults; ending or cancelling a macro restores the brightness preferences held before loading it. Other evolutions keep their existing history behavior.

### 3. Contour Lines (Topography)

**File:** `js/simulations/contour.js`

An edge-detection algorithm that generates topological contour maps based on color gradients. In the simulation control panel, the fixed Contours button uses a small organic boundary with four inner corner marks, in the same white ink, size and line weight as neighboring utility buttons. It sits below the always-visible Symmetry control, outside the evolution overlay, and shares its own position with Separators via downward swipes. Tap applies one contour pass immediately without arming or replacing an evolution. If an ordinary evolution is running, the action first pauses and commits that run, then records one independent artwork action for Undo/Redo. While paused, the existing armed evolution remains selected. Swipe up opens Contours settings directly, without an armed-selection requirement. Loaded macros block manual activation and settings edits.

Contours preferences are separate from Cracks: sensitivity and line color use the optional `contourAction` settings/profile field. Line Color offers the first or last color of the current sort and the first color by Luminance. Legacy profiles retain their existing rule format. The saved Luminance Anchor switch sets the opening line color, while the profile stores sensitivity and the dialog’s explicit choice for profile loads. Saving settings never paints or changes Cracks rules. New one-shot recipes use version-1 `CONTOUR_APPLY` commands with explicit rules; playback uses those rules without replacing personal preferences. Legacy `contour` PLAY/STEP/SIMULATION_RULES records and saved `mode: contours` snapshots still use the original engine and generation behavior.

* **Threshold Logic:**
    * The user UI defines `sensitivity` (0-100), which maps to a threshold percentage (nominally 1% to 50% of the palette length). The current implementation uses `sensitivity || 30`, so a value of zero falls back to 30 rather than reaching the nominal zero-sensitivity endpoint.
    * A tile is marked as an "edge" if the absolute difference in index (`Math.abs(currentK - neighborK)`) between it and its North/South/East/West neighbors is at least `LUMINANCE_THRESHOLD`.
* **Execution:**
    * It reads the entire board first (`indicesToChange`), then applies the contour line color (Darkest or Lightest index) simultaneously. This prevents cascading chain reactions within a single frame.

### 4. Erosion (Granular Physics)

**File:** `js/simulations/erosion.js`

A downward-falling visual model of sediment settling and weathering. The following original rules describe Lateral carving (`legacy`); the channel modes use the separate rules below.

* **Palette Mapping:**
    * The palette is virtually sliced into three states based on index percentages: `Earth` (Bottom 20%), `Air` (Middle 60%), and `Water` (Top 20%).
* **Physics Rules:**
    * Only `Water` tiles (the final palette entries) actively fall; ordering determines the material roles.
    * **Direct Fall:** Swaps with `Air` immediately below.
    * **Weathering:** If it lands on `Earth`, there is a chance (`erosionStrength`) it will "erode" the earth tile (incrementing its index by 1) before sliding.
    * **Sliding:** If the path directly below is blocked, it checks the bottom-left and bottom-right diagonals. The legacy pass scans from the end of the board toward the start and chooses the right diagonal with 75% probability when both are available; this bias is not a physical balance guarantee.

The button cycles **Channel carving (`channels`) → Forward carving (`channels-solid`) → Lateral carving (`legacy`) → Off** while paused, skipping Off while running. The original rules above remain the legacy mode.

* **Channel carving:** The first 20% of palette indices are air, the middle 60% earth, and the last 20% water. These roles follow palette order, including custom sorting.
* Water erodes at most one adjacent earth cell (below or beside it) per generation, reducing its palette index until it becomes air. It prefers downward movement, then diagonals, then sideways movement into air.
* **Forward carving:** Shares channel-carving movement, but the first 20% of indices are earth and the middle 60% air. Earth erodes forward through palette indices until it becomes air. The final 20% remain water.
* Each water cell moves at most once per generation. Water remains at the floor; no water is injected or removed. Gold cells are protected in the channel modes; the legacy pass does not apply the same exclusion. The selected mode is included in project saves and action-log rules.

Channel/Forward carving have per-mode acceleration stages. Factory Forward/Channel values are I/V, III/V and IV/V for profiles 1/2/3. Acceleration controls the erosion contacts needed to cross the earth range; `erosion-settings.js` resolves relative stages against palette length. Recipes record the resolved `erosionEvents` count, preserving old runs independently of later UI stage definitions. Legacy pace/count fields retain their compatibility behavior.

### 5. Geometric Flow and radial sorting

**File:** `js/simulations/spiral.js`

Most modes calculate a target using angle and distance from the center, then swap colors with suitable neighbors. A square grid still constrains local movement, so radial motion can appear polygonal. Some modes track moved cells; this is not a universal rule for every branch.

| Internal ID | English label | Behavior / exposure |
| --- | --- | --- |
| `turbine2` | Turbine 2 | Legacy files/replay only; new selection belongs to the circular modes button |
| `b` | Pinwheel | Legacy Spiral files/replay; available through Geometric Flow using the Gravity engine |
| `left` | Turbine | Inward spinning flow with stronger angular variation; on the Geometric Flow button |
| `radial` | Diamond | Inward targeting without spin; included by default in the Geometric Flow cycle |
| `down` | Hexagon | Inward targeting with its own spin parameters; included by default in the Geometric Flow cycle |
| `triangle_gravity` | Diagonal Gravity ↘ | Earlier palette colors converge from both sides toward the upper-left to lower-right diagonal |
| `triangle_gravity_mirror` | Diagonal Gravity ↙ | The same flow mirrored across the board, toward the upper-right to lower-left diagonal |
| `horizontal_gravity` | Horizontal Gravity | Earlier palette colors converge from above and below toward the center row |
| `vertical_gravity` | Vertical Gravity | Earlier palette colors converge from the sides toward the center column |
| `tornado` | Tornado | Side-view 3D particle tube with perspective and front/back circulation |
| `black_hole` | Circle | Legacy Spiral files/replay only; new selection belongs to the circular modes button |
| `a` | Experiment A | Cached radial order with fixed-stride bidirectional passes; on the circular modes button |
| `vortex` | Vortex | Legacy files/replay only; no longer a selectable option |

Geometric Flow is available by default. Its technician switch controls whether it appears in the drawer. The cycle dots beneath each shape are stored in profiles and settings TXT, with at least one shape required. Reset to Default enables Diamond, Hexagon and Pinwheel. Save applies the cycle membership, and Cancel discards it. An active shape excluded from the cycle keeps running until the next tap. Holding the button resets to the first enabled shape. The four line modes are now selected through Gravitational Sort. Existing artwork, Undo/Redo and recipes can still restore the original Spiral line IDs and phases, including the historical Triangle modes. The Geometric Flow button selects Pinwheel using the Gravitational Sort engine. Its original Spiral ID remains readable for existing projects and replay. Turbine, Experiment A and Tornado are selectable from the circular modes button. Tornado models particles rotating around a vertical axis, viewed from the side with the camera near ground level. Height-dependent radius narrows the tube toward the ground; perspective projection, depth testing, sparse helical strands and palette-based depth shading reveal front/back circulation. Particle height has a gentle bounded drift. It renders palette indices onto the board, using index zero for empty background cells, rather than preserving the original tile counts. Protected gold cells remain intact. Ordinary painting and Nudge edit the visible frame; the next particle generation redraws unprotected cells from the particle model. New selections use `tornadoVersion: 3` and an explicit `tornadoFrame` counter, carried in recipe rules, artwork checkpoints and Undo/Redo; it never uses wall-clock time. Versions 1 (cone) and 2 (planar flow) remain available only for older recordings/checkpoints. Selecting Tornado again opts into version 3. Tornado remains available in saved projects, mode memory and macro replay. Circle is no longer offered in Spiral settings or its cycle; old Spiral Circle projects, profiles/settings and recipes retain their original behavior and icon through the shared `js/simulations/circle.js` engine. Vortex is removed from the settings choices and button cycle; its engine and ID remain readable only for older saved files/recipes. Paused cycling includes Off. Live cycling wraps to the first enabled Geometric Flow mode and keeps the generation counter. Go Dark preserves its mode and arming. Turbine 2 is no longer offered in Spiral settings or its button cycle. Existing Spiral `turbine2` projects, profiles/settings and recipes remain readable and retain their original fixed 60% behavior through the shared engine in `js/simulations/spiral-turbine2.js`; the old icon remains available for these restored states. Their next cycle tap follows the normal cycle rules for settings-only modes.

Turbine (`left`) delegates to `js/simulations/spiral-turbine.js`. It caches double-precision static geometry by board size, refreshes the time-dependent sine/cosine field once per row/column every generation, and scans for the first two closest neighbors instead of allocating and sorting an eight-item candidate list for every cell. Original stable neighbor ties, 60% second-neighbor selection, 60% swap acceptance, row-major in-place updates and gold protection remain intact. Tiles can still move more than once in a generation. Its reusable buffers total about 1.7 MB at 327×327; pixels and palette state are never cached, so painting and sorting stay live. The wall-clock field is retained, without a new recipe format or an uncontrolled pixel-identical replay guarantee. Controlled old/new comparisons must use the same clock and randomness.

The shared Circle engine caches geometry by board size and convergence progress by board reference. It preserves colors through swaps, can swap nonadjacent positions in its radial passes, and restarts convergence after edits or palette remapping. Its swaps include gold tiles. Experiment A's active branch is not the older commented-out time-budget implementation. It retains its cached randomized tie order and random swap acceptance: recipes preserve rules and generations, without a pixel-identical stochastic playback guarantee. The browser check controls geometry and swap randomness separately to compare results with cold or warm caches. Preserve these IDs when changing displayed names.

### 6. Chi Flow

**File:** `js/simulations/chi_flow.js` — internal evolution ID: `sandpile`.

Chi Flow is a color-index cellular automaton, rather than a classical Abelian sandpile with conserved grains:

1. Count the eight neighbors with index greater than zero. Neighbor lookup wraps at board edges.
2. For a cell at index zero, a matching `awakening` count changes it to index one.
3. For an active cell, count neighbors ahead of it within `reach` in cyclic palette order. A matching `flow` count advances its index by one, wrapping at the palette length.

`reach` is a distance in **palette indices**, not a spatial radius. Auto (`0`) uses `max(2, floor(numberOfColors / 6))`. The UI rule choices are 1–8. Magnetic Reach exposes 50%, 75%, 100%, 200% and 400% of Auto, rounded and clamped to the palette range. Older intermediate percentages, offsets and absolute reaches remain readable through `chi-reach.js`. Recipes store resolved absolute reach rather than reinterpreting the preference during playback.

An ignition pass operates when the input has between one and 149 active cells. It injects random palette entries in bounded 9×9 areas around those cells. It is stochastic and does not independently ignite a completely empty board. This engine does not apply a general `isGold` exclusion.

Default rules correspond to Harmony. Presets are centralized in `CHI_FLOW_PRESETS` in `constants.js`; the low-level fallback is Yours → Ripples → Nova. Factory profile 1 overrides it with Topography → Harmony → Ripples. Profile 2 uses Harmony → Ripples → Alexis. Profile 3 uses Electric → Harmony → Alexis at 400% reach. The user can replace any of those positions without changing the engine ID.

### 7. Turing Patterns (Reaction-Diffusion)

**File:** `js/simulations/turing.js`

An implementation of the Gray-Scott reaction-diffusion equations for biological/chemical-style patterns such as stripes and coral.

* **Memory Architecture (Ping-Pong Buffers):** It uses pre-allocated `Float32Array` buffers for chemical A and B concentrations. It swaps current and `next` buffers to reduce allocation in the numerical loop; mapping chemicals back to board tiles still allocates.
* **Laplacian Convolution:** Computes diffusion using a 3x3 kernel with precise mathematical weights: Center (-1.0), Adjacent (0.2), and Diagonal (0.05).
* **Visual Mapping (Non-Linear):** Chemical float values aren't mapped linearly to the palette.
    1. **Stretching:** The active chemical range `[0.05, 0.78]` is stretched to cover `[0.0, 1.0]` so no palette colors are lost.
    2. **Gamma Correction:** Applies a power curve (`Math.pow(visualValue, 1.5)`) to push the majority of the board into deeper, darker palette colors, leaving the bright colors for sharp, highly-concentrated edges.

Turing initializes chemical buffers from nonzero, non-gold board cells; if none exist, it seeds the center internally. Subsequent board-index edits synchronize into chemical state before stepping. Chemical neighbors wrap at edges. One visible generation runs `max(3, floor(n / 25))` numerical iterations. Displayed gold cells are retained. JSON artwork exports omit the chemical buffers and are not exact resumable Turing checkpoints.

### 8. Magnetism

**File:** `js/simulations/magnet.js`

A spatial attraction engine using anchors around the selected palette entry. `anchorColorIndex = -1` resolves to index zero in the current ordering. The main cycle is Combined Cosmic → Cosmic → Regular → Combined Regular; Time and Expand remain selectable through settings. A small switch beside Anchor optionally locks the anchor to the darkest color in default Luminance order, independently of the current sort, in every Magnet mode. Off is the legacy default (Root follows current index zero, or a manually selected color). While On, Root and the manual color picker are hidden. Turning Luminance off reveals them with the previous manual selection. The compact palette grid scrolls with the rest of the settings body, and the footer stays visible. Palette changes resolve the darkest color again, with original-order ties. Dialog Save applies the draft; Save to profile persists it. The optional `anchorColor: "luminance"` rule travels with existing settings/artwork/history and macro rules; older recordings without it retain current-sort behavior.

Magnet identifies board colors using the same wrapped palette indices as rendering, including indices left over after switching to a shorter palette. Indices that wrap to the same palette entry therefore share anchor membership even when their stored values differ. Relative ordering still follows the selected sort and anchor; stored tile values are preserved. The fallback cache also tracks palette length, and newly painted anchors are recognized on the next generation.

The Magnet settings dialog includes three **Anchor points** buttons, offering maximum sample counts of 300, 600 and 1,000 for nearest-anchor modes. The default is 600. Switching Magnet types retains the chosen count. The six method buttons show the mode names beneath their icons, starting with the four toolbar modes in cycle order. Each icon sits in a small square filled with a fixed color from the 23-color Hearts palette. The sample-count buttons are compact squares. Method, anchor color and sample count remain drafts until Save; Cancel discards them. Saving during a running Magnet applies the choices together and records generation-stamped rules, including during live painting. The choice is included in settings TXT and follows the simulation-rule policy for Save to profile. Actual samples can be fewer than the selected maximum. A recorded macro uses its own optional `anchorLimit` in Magnet rule payloads; a missing value always means legacy 300, regardless of the current selection. Historical recordings with 1,500 or 2,000 remain readable, but these values are no longer offered in settings. Replay overrides never enter profile rules, survive macro pause/resume, and clear on Stop/completion or a new playback. A selection made during macro playback affects later manual runs only. At 300, new recordings retain their original rule payload. Unknown limits are rejected before a file replaces the current macro.

Combined field is built into two dedicated types, `field_magnet` and `field_cosmic_magnet`, both selectable from the toolbar cycle. Combined Regular uses a rounded horseshoe with three motion lines. Combined Cosmic uses a chamfered horseshoe with filled poles. Settings also offers Time Magnet, with inward-facing poles, and Expand, with lines pointing outward. Settings, Evolution map and macro activity reuse the toolbar symbols. Selecting a combined type disables Anchor points; no sample limit applies. The separate experiment switch has been removed. The selected type persists as the ordinary Magnet method in profile/settings rules. Old method IDs, 300-anchor fallbacks and `fieldModel: "combined-v1"` recordings remain readable, including historical combined Time/Expand.

In the combined types, all eligible perimeter anchors contribute to a softened inverse-square attraction field. Sources are deposited bilinearly onto a grid of at most 25×25 nodes and the resulting vectors are interpolated back to board cells (`js/simulations/magnet-combined-field.js`). This is a spatial approximation and an artistic attraction field, not a solver with magnetic poles. The source field is rebuilt each generation, including live drawing and sorting; reusable buffers and a geometry-only kernel bound its calculation independently of anchor count.

The combined vector ranks forward neighboring steps, with diagonal-length compensation. Regular, Time and Expand can try three candidates; Cosmic tries only the best. Regular/Cosmic retain their 80% movement gate; Time and Expand retain their opposing palette-relative probability weights. The existing color-order swap condition, protected gold, complete tile data and at most one swap per pigment per generation remain intact. Symmetric forces may cancel and leave a cell stationary. No persistent field state is needed for Undo/Redo. New recordings include optional `fieldModel: "combined-v1"` in the existing Magnet rules payload. Missing metadata on old method IDs selects nearest mode during playback; the two new combined method IDs imply the combined field; unknown field versions are rejected before replacing the loaded macro. Replay uses the recorded field choice without changing the viewer's session preference, clears overrides on Stop/completion/new playback, and records live switches through generation-stamped rules. The grid/kernel/movement convention belongs to version 1 and must not be silently changed for those recordings.

* **Buffer reuse and in-place updates:** This file deliberately trades modern syntactic sugar for raw speed:
    * Reuses a flat `Uint8Array` to track moved pixels instead of using `Set()`.
    * Uses classic variables for swapping (`temp = a; a = b; b = temp`) instead of array destructuring `[a,b] = [b,a]`.
    * Uses multiplication for squared distances in hot loops. Anchor coordinate objects can still be allocated; do not describe the whole engine as zero allocation.
* **Nearest-anchor search:** Above eight sampled perimeter anchors, all four modes build an exact squared-Euclidean nearest-anchor map once per generation (`js/simulations/magnet-nearest-map.js`). At eight or fewer they retain direct scanning. The map keeps the same sampled anchors and original-order distance ties; movement order, neighbor ranking, protected cells and random calls remain unchanged. Reusable typed buffers use approximately eight bytes per board cell plus row scratch space, and are released with Magnet caches. The map is rebuilt every generation, so live painting, anchor changes and sorting use the current board. No macro format or simulation-version change is involved.
* **Execution Modes:**
    * `magnet`: Organic attraction with alternative neighbor candidates.
    * `cosmic_magnet`: Strict/geometric attraction toward the best candidate neighbor.
    * `time_magnet`: Uses palette-relative modular ordering and alternative neighbor selection; its displayed name does not mean the code uses a wall-clock timer.
    * `expand`: Uses the opposite palette-relative movement-probability weighting to Time. It retains the same targetward proposals and color-order swap condition; it does not create opposite magnetic poles.

### 9. Gravitational Sort

**File:** `js/simulations/gravitational_sort.js`

Spatially sorts current palette indices with direction-dependent comparisons. “Heavy” or “dark” describes palette order here, not an independently recomputed luminance.

* **In-place sorting and caching:** Operates entirely by mutating the `nextBoardState` in place, avoiding board copies during the sorting passes. Radial cache construction allocates when needed; this is not a blanket zero-allocation claim for the entire application.
* **Directional Vectors:**
    * `up` / `right`: Linear sorts that move earlier palette ranks toward the bottom and right edges, respectively. `reverse_up` / `reverse_right` reflect the same sweeps toward the top and left edges.
    * `center_x`: Pulls lower indices toward the center using four-neighbor distance checks.
    * `turbine2`: Smoother inward spinning flow; replaces the circular `vortex` choice in settings and has moved to the circular modes button. It uses the existing thin open-spiral icon and fixed 60% Strength for new selections. Cardinal/diagonal/stay sampling, time-based eddies, gold protection and at most one swap per tile per generation are retained. Colors and tile values are preserved. Geometry/scratch buffers depend only on size; replay is stochastic, as before. The shared Gravity/legacy-Spiral engine caches the static angle term with its original Float64 arithmetic, and refreshes turbulence sine once per row and cosine once per column each generation. Two reusable wave buffers add 16 bytes per board row (5,232 bytes at 327×327). The full shuffle, clock sample after it, RNG order, weighted directions and swap rules stay unchanged; wave values are never frozen between generations.
    * `black_hole` (Circle): The circular modes button uses the existing π icon. It uses the unchanged Circle algorithm formerly selected in Spiral. Strength has no effect and is not offered for this mode. Its radial swaps include gold cells and may be nonadjacent. Geometry is cached by size and convergence progress by board reference; edits to a settled board restart sorting.
    * `vortex`: Legacy cached radial sorting remains readable in saved settings/projects and recipes, but is no longer offered in settings.

The default Gravity cycle is Up → Right → Horizontal Gravity → Diagonal Gravity ↘ → Center. Reverse Vertical, Reverse Horizontal, Vertical Gravity and Diagonal Gravity ↙ are available in settings. While paused, the cycle ends with Off. A dot beneath each of the nine directions controls cycle membership. Save stores the membership in the profile, including a minimum of one enabled mode. An excluded active mode remains active until the next tap, and holding returns to the first enabled mode. Pinwheel is selected through Geometric Flow and retains its Gravity engine and recording ID. Older default cycles migrate to the new defaults, and explicit selections for modes that remain in a family are retained.

### 10. Game of Life

**File:** `js/simulations/game_of_life.js`

An artistic adaptation of the classic cellular automaton. Paint 3 is the default in profiles 1/2 and uses survival 0–8 and birth 3–8. Paint 4 is the next preset and keeps birth 4–8. Saved profiles using the old Paint 4 defaults through Yours adopt Paint 3. Explicit preset choices retain their saved rules. Settings files that omit the original V1 cycle still decode with Paint 4. Presets are centralized in `GAME_OF_LIFE_PRESETS`; profiles 1/2 start with Yours → Shuffle → Coral, while profile 3 starts with Paint 1 in the first slot.

* **Dead Color:** The second small switch beside Genetics selects **first in current sort** (default, unchanged index-zero behavior) or **darkest by Luminance**. The latter anchors the dead color to the first color in the palette's default dark-to-light Luminance order, independently of the active sort and genetics method. It resolves again when the palette changes; equal-luminance ties retain original palette order. All other colors count as alive; dying cells take the selected dead color. Gold tiles stay immune and do not count as live neighbors.
* **List-Based Rules:** Supports complex rulesets by checking if the live neighbor count is `.includes()` in the survival/birth arrays (e.g., survival: `[2, 3]`, birth: `[3]`).
* **Boundaries:** Game of Life checks neighbors within the board; it does not wrap edges like Chi Flow.
* **Color Genetics:** RGB genetics (default) finds the closest palette color to the live parents' average RGB. Palette order genetics instead uses their rounded average current palette rank, avoiding the selected dead index when possible (above zero in the default mode). Genetics affects newborn colors, not survival/birth lists, and is shared across all three rule slots. Dead-color choice is shared separately across those slots. Sorting therefore changes Palette order inheritance. Both switches are dialog drafts until Save; Cancel discards edits, and Reset selects RGB/current-sort without applying until Save. Save to profile retains these session choices on reopening. Undo/Redo restores artwork without undoing preferences.

### 11. DLA (Diffusion-Limited Aggregation)

**File:** `js/simulations/dla.js`

Random walkers move until they touch an existing crystal, then add a colored cell. Initialization and respawning use available board positions, rather than always launching from edges. Existing non-gold cells with index greater than zero are the only crystal seed. Entering on an empty board never paints a center seed; draw a nonzero seed to allow growth.

The button cycles Genetics → No genetics. Saving the settings dialog keeps the current particle-step count and Genetics choice outside artwork Undo/Redo. Project and recipe playback still use their recorded values:

- Genetics averages valid neighboring crystal colors, finds the nearest palette entry and retains a successful-color fallback.
- No genetics derives the entry from crystal size modulo palette length.

Both avoid index zero when creating crystal cells. `emptyIndices` supports respawning on crowded boards. A fresh DLA entry rebuilds crystal and walkers from the current board; live Genetics/No genetics changes retain that runtime. Brush samples and replayed strokes synchronize crystal/empty-cell indexes. Before resuming or stepping after a size change (including Undo/Redo), DLA rebuilds walkers for the current dimensions without painting. If Undo, drawing or Contours reopens cells after all walkers are exhausted, synchronization repopulates walkers so growth can continue from the current artwork; ordinary same-size edits retain surviving walkers. Undo/Redo restores the exact visible board, not the subsequent random walker path. Gold is not universally protected: sticking can overwrite a gold cell. DLA uses `Math.random`, so recipes do not promise identical pixels, and JSON does not retain walkers. The `fastMode` branch currently returns the state unchanged; do not assume it is an implemented faster variant.

### 12. Nudge

**Implementation:** `js/app.js` (`applyNudgeLogic`, `getNudgeTiming`, `applyNudgeTiming`).

Nudge moves editable tile indices toward higher or lower entries of the current palette. One control selects Brighter → Darker → Off while paused; selecting or changing its direction never paints a generation. Use Single step or Play to change the board. During playback, direction changes alternate Brighter/Darker without pausing or resetting the generation counter or history segment. The icon follows the active direction and resets to Brighter when unarmed. Both directions reuse one SVG/path to avoid residual hover-glow layers across Brighter/Darker/Off cycles and follow the same idle and playback theme ink as the other drawer evolutions, retaining the shared armed gold stroke, line weight and scale used by Gravity. Both directions share the swipe-up speed settings. Nudge is inside the overlay, defaults to the first drawer’s lower-left slot and can be moved or swapped through Evolution map. It is visible only in simulation mode and only on its assigned drawer. Both directions map to this one drawer identity for the active marker, while the engine IDs stay distinct. Saved layouts without Nudge gain it beside the reserved center navigation place or in another empty non-navigation place. Older occupied navigation places are migrated without losing their simulations. Engine IDs remain nudgeBrighter/nudgeDarker; new selection-only Nudge Mode Changed commands are separate from legacy NUDGE commands, which retain their immediate-step behavior during replay. Single step performs one shift; continuous playback uses the selected interval, default 35 ms. Zero selects a shift on each available frame, not an unbounded loop.

Timing preferences use `colorGridNudge`; use Save to profile to retain session timing changes on reopening. Recorded timing uses `nudgeTimingVersion: 1`; legacy recordings without this metadata retain their original frame-counting behavior. Replay timing is separate from the saved user preference. Avoid interpreting old generation tags with the new interval semantics.

### 13. Islands

**File:** `js/simulations/islands.js`

Islands has two human cycle positions: **Classic → Oil on water → Off** while paused, alternating Classic/Oil while running. Classic uses the original leaf at 90% scale and retains its neighbor-copy engine, gold protection, PRNG and activity controls. It chooses a random cell and cardinal neighbor, skips edges without wrapping, and attempts `max(1, floor(cellCount × activity))` copies per generation (default 5%, range 1–50%).

The second position uses the same `runOilGeneration` engine and the existing Oil settings dialog. Swipe up on the drop to edit presets or individual values, including during playback. The default is Balanced with 80% tension, 20% buoyancy and 70% mobility. Classic activity is independent.

Live cycling keeps the board, generation counter, Classic activity and PRNG cursor. The nested Oil frame cursor is retained when returning to Classic and restored when selecting Oil again. JSON, history and recipes serialize cloned `oilState` and `oilRules` values. Live settings changes are recorded at the current generation. Legacy Oil sessions without `oilRules` use the original fixed values. Resizing resets the nested Oil state on its next generation for the new dimensions. Fresh selection and mode-reset hold still choose Classic.

Classic uses Islands version 1; Oil uses version 3 with `mode: "oil"`. Version 2, `mode: "proximity"`, remains supported for old artwork and recipes and retains its original dotted-leaf display during restoration. It is no longer in the human cycle; the next manual tap from a restored proximity session selects Classic. Its old acceptance probability remains `1 / (1 + 4 × distance / span)` in current palette ranks. Sessions retain seed, PRNG cursor, steps and activity; mode changes record the full session at the current generation. No profile/settings file version changes are introduced. `tools/check-islands-oil.mjs` checks settings on both modes, native painting, settings availability, history, projects, live cycling and new/legacy replay.

### 14. Cracks (experiment)

**File:** `js/simulations/cracks.js`

Cracks has a standalone simulation button. Tap selects/arms Whole board without painting. Paused taps cycle Whole board → Dead cells only → Off; during playback they alternate Whole board / Dead cells only, skip Off and preserve the current generation/run. A small hollow cell mark at the top-right of the branching icon identifies Dead cells only; the inactive button shows the unmarked Whole board icon. The settings selector and icon remain synchronized. New human entries always start with Whole board; explicit project and recipe restoration still uses its recorded area. Use Play/Pause or Single step to evolve the board. Swipe up opens only Cracks settings. Contours is now a separate one-shot utility below Symmetry; it is never part of the new Cracks button cycle. Existing toolbar layouts retain their `contour` slot for Cracks. Cracks grows thin branching fractures in colored material and stops at existing line-colored cells, protected gold and the board edges. Line color follows the brush; sensitivity remains exclusive to Contours. Draw colored areas and press Play or Single step. Drawing remains available during playback. The branching icon marks Cracks. This is a visual experiment, not a physical stress model. Runtime tips and the deterministic random cursor are optional project/history/macro fields; old contour recordings still use the original engine. Profile preferences and file format versions are unchanged.

Paused cycle selection records effective `SIMULATION_RULES`; Off uses a validated version-1 `Cracks Mode Changed` command. Live changes reuse the existing rules/runtime recording. Legacy shared Contours/Cracks commands are unchanged.

Cracks resumes growth after new brush painting, including Pause → paint over old cracks → Play. Painted material queues a local nucleus without painting during Pause, while surviving tips continue. New sessions use engine version 3; version-1 saved sessions and recipes retain finite-root behavior, and version 2 retains its original renewal behavior. Pending nuclei are included in existing snapshots for Undo/Redo, JSON and macro replay. Protected gold does not create a nucleus; in solid-color modes, painting the line color does not either.

Cracks has a separate native settings dialog (swipe its selected button up), available paused or running. Material influence starts at 0% (no material response); any positive value enables the effect: early palette ranks are harder, later ranks softer. Hard areas remain intact, while tips slow down or turn toward softer neighbors. Sorting changes the material roles without changing the visible colors. Off or 0% restores the previous geometric growth exactly. Settings include influence and growth; Cancel, Escape and outside dismissal discard drafts, and Reset changes only the draft. Save is recorded at the current generation during a run, without pausing. Settings are included in settings TXT and relevant JSON/history snapshots; Save to profile retains session rule changes on reopening; recipe material overrides are temporary and do not replace user preferences. Older engine versions ignore the material feature unless settings are deliberately saved for a new version-3 run.

When all Cracks tips have stopped, pressing Play renews the finite nucleus budget if adjacent eligible material remains, even without new painting. Saving Cracks settings also prepares this renewal, including during playback. This action does not paint while paused, does not reset surviving tips or the random cursor, and preserves hard, line-colored and gold barriers. The renewed nucleus is recorded in the existing runtime snapshot for exact replay; version-1/2 sessions keep their original behavior.

Saved Cracks preferences (influence and growth) stay in effect across drawing Undo/Redo, including repeated Undo into strokes made under older settings. Saving preferences does not create a drawing-history action. Runtime tips and the random cursor still follow artwork history; explicit project loads and macro playback retain their recorded settings. New Undo/Redo recipe checkpoints record the effective retained preferences.

Cracks settings also expose the existing growth constants: branching chance (0–100%), steps between branching opportunities (1–40) and curvature (0–200% of the original drift). They work independently of material response. Save and Reset follow the same draft/profile behavior as other Cracks preferences; drawing Undo/Redo retains them, including saved defaults. The original 65% / 11 / 100% values preserve legacy growth; the current opening/Reset preset is Fibonacci Bloom as specified below. Version-1/2 runtimes ignore these controls until deliberately saved/upgraded; old version-3 recipes use the original constants when tuning is absent. Custom tuning is an optional `rules.contour.growth` extension and is recorded explicitly for new recipes.

Growth area offers **Whole board** (default) and **Dead cells only**. Dead cells are rank zero of the current palette order, not a luminance threshold. Dead-only growth preserves colored and gold cells, including when selecting rainbow; dead pockets inside the artwork are eligible as well as the outer background. Material influence is inactive and hidden in dead-only mode, while its saved value is retained for Whole board. Changing area through the button or Save starts new tips in the selected area without repainting the artwork or resetting the random cursor. The opening Fibonacci Bloom preset retains the saved growth area. The optional `growth.area: dead` value travels with profiles, settings, artwork/history and recipe rules; missing/Whole board stays canonical legacy behavior. Drawing Undo/Redo retains the selected area like the other Cracks preferences; restoring an action from another area renews its tips without resetting the random cursor. Macro overrides do not replace personal settings. Engine versions 1/2 ignore this control until explicitly upgraded by saving settings or cycling the growth area.

Cracks settings use a flat layout like the other evolution dialogs: centered title, the two-option growth-area selector, three labeled slider rows with inline values, material influence, then growth presets beneath the manual controls. Presets are five square symbol buttons with small accents sampled from New-York Autumn and Autumn into Winter; names remain available as hover titles and accessible labels. A gold border/check marks the selected preset. The separate footer uses the app’s gold Save action, an outlined neutral Cancel action and a quiet Reset link. Sliders span the available body width beneath their labels and values, with 24px handles and 44px touch tracks. Material influence has no checkbox: 0% is off, positive values are on. Disabled imported material settings display 0% without altering anything until Save. Initial focus goes to the dialog title without a decorative outline; keyboard navigation still highlights actual controls. Line color is always the live brush color and has no settings control. Every applicable setting is shown directly; there are no collapsible or advanced sections. The body scrolls independently while Cancel, Save and a quieter Reset action remain available. Only section titles, preset names, control labels and their current values are shown; explanatory paragraphs and duplicate preset-value summaries are omitted. Sections use simple dividers rather than nested cards. Darkest, Lightest and Original anchor are no longer Cracks color modes. The engine has one source: the live brush, including Rainbow. Saved artwork pixels remain unchanged on loading.

Cracks growth presets are First Whisper (65% / 11 / 100%), Quiet Flow (40% / 22 / 100%), Crystal Paths (40% / 22 / 0%) Fibonacci Bloom (55% / 8 / 130%) and Parsley (90% / 3 / 140%), listed as branching chance / interval / curvature. The five buttons fit in one row with slightly smaller symbols and edit only the three growth values; Growth area, Material and the selected brush stay unchanged. Exact values determine the selected preset; other values show Custom. Save persists numeric values without a preset identifier, and Cancel discards the draft. Reset restores Fibonacci Bloom with Whole board growth, material influence at 0% and Brush color as the line source. Explicit material On values in files/recipes remain On; missing growth in old recipes retains the original 65% / 11 / 100% behavior.

Profiles explicitly default Cracks growth to Fibonacci Bloom; older local profiles missing growth receive those defaults once, while explicitly stored values retain their meaning. Later explicit selections of the legacy preset remain valid even when represented by omitted canonical growth. The profile default-star comparison treats the historical default line-color field and the current brush-only Cracks color as equivalent. Settings/recipe compatibility fallbacks remain unchanged.

The Cracks drawer icon shares the Crystal Paths preset’s shape. Cracks opens with Fibonacci Bloom (55% branching / 8 steps / 130% curvature) and Brush color as its line source on every app entry, after applying stored startup/profile settings. Session edits and explicit profile, project and macro loads still use their own values. Legacy missing-growth recipes retain 65% / 11 / 100%; the opening default never rewrites those rules.

Cracks always follows the live selected brush; an empty brush falls back to Darkest. Existing pixels keep their colors. Rainbow chooses a deterministic palette color per new cell and uses an optional sparse visited-trail map for collisions instead of color equality. The map is ignored for solid colors and survives project/history/recipe round trips. Painting over visited cells clears those marks without advancing a paused simulation. Returning from a solid color to rainbow retains the remaining rainbow trail; solid-color modes keep their original color-based collision behavior. Live brush-source changes are recorded as simulation rules independently of the brush chosen during replay. Saved Cracks settings remain independent of drawing Undo/Redo.

Holding the evolution-entry control to initialize the board also discards the Cracks runtime (tips, nuclei, random cursor and rainbow collision trail), including when the board size stays unchanged. Saved Cracks rules remain intact. Undo/Redo restores the respective old/new artwork runtime, and new post-initialization recordings start from the fresh run. Existing GO_DARK recipe behavior is unchanged. Material response still treats palette index 0 as a hard barrier at influence 50% or above; initialization does not bypass that rule.

Cracks now starts a freshly selected human run with a crypto-generated seed, including return from Brightness. Older recordings of live Contours→Cracks transitions retain their recorded seeds and runtimes. Its initial random cursor exists before PLAY/STEP recording and the first history checkpoint. Pause/Play continues the same runtime; existing recording fields already serialize the cursor, so macros and restored snapshots retain the recorded sequence. `createCracksState` keeps its fixed legacy fallback; no growth rules or recording schema changed.

### 15. Resonance

**Files:** `js/simulations/cymatics*.js`, `js/cymatics-settings.js`

Resonance (internal ID `cymatics`) starts in the leftmost position of the second drawer’s bottom row. Select it and use Play or Single step. Swipe up for settings while selected, including during a run. Settings provide map buttons and Frequency, Phase motion and Strength controls. Cosmological Empathy defaults to 10% Strength for fresh preferences and Reset. Other maps default to 35%. Explicit saved values remain authoritative.

Circular Empathy (version 3) is the default Resonance map at 811 Hz. Interference (version 4) starts at 11,000 Hz. In Heart (version 7), at its default 123 Hz, two broad diagonal waves travel across the board, and existing pigments gradually gather along a centered heart. The contour forms over 150 generations and breathes gently around its vertical axis. The waves keep their motion around the heart and weaken near its contour as it forms. Frequency changes the wavelength and the softness of the contour. Phase motion animates the waves and the breathing; formation also works with phase motion off. New Heart selections record the centered field version. Recordings without that version continue to use their original field. The original maps remain available: Diagonal (version 1), Crosshatch (version 2), Circular Empathy (version 3), Interference (version 4), Clouds (version 5), and Cosmological empathy (version 6). The toolbar shows the full symbol for the selected map, matching the settings. The inactive button previews its next enabled map. Resonance settings let you choose which of the seven maps appear in the toolbar cycle. Removing the current map keeps it active until the next tap. Both Empathy maps are selected and configured from the Resonance button. The six original maps keep their recording IDs. Interference uses two crossing waves, Circular Empathy uses the original Hz symbol, and Cosmological Empathy uses a smaller Hz inside a circle. These symbols are shared by the toolbar and settings. The default toolbar cycle starts at Circular Empathy. Existing saved map tuning remains available. A legacy omitted map version still means Diagonal. Off returns the button to the first enabled map. It retains the active runtime, generation and phase on running map changes. Each map remembers its own frequency and Strength: fresh Crosshatch and Clouds use 20,000 Hz, Diagonals uses 11,831 Hz, Interference uses 11,000 Hz, Circular Empathy uses 811 Hz, and Cosmological Empathy uses 800 Hz. Phase motion starts on, follows the existing generation cursor and freezes on Pause. The frequency slider remains logarithmic from 20 to 20000 Hz. Clouds blends nine directional waves across three spatial scales; Cosmological empathy now uses a single centered radial gradient, without repeating rings, angular lobes, islands or bridges. Its radial field increases smoothly from the center all the way to the square’s corners; there is no clipped or inactive exterior. This map uses continuous-angle disk proposals mixed with whole-board exchanges instead of eight-neighbor transport, avoiding polygonal fronts. Frequency controls the falloff and exchange reach; Phase gently modulates that reach by ±3.5% while the center stays fixed. These controls change the flow during settling, rather than imposing a frozen circle boundary. Both use the recorded generation cursor; their field motion cycles after 1200 generations, with cached geometry and the previous field calculations unchanged. These are artistic fields rather than acoustic or cosmological solvers. The field is an artistic approximation, without sound; adjacent color exchanges conserve pigments and protect gold cells.

Frequency and Strength use separate optional `cymaticsFrequencies` and `cymaticsStrengths` preference tables. Fresh/reset Strength is 10% in Cosmological Empathy and 35% in the other maps; old preferences without the Strength table initialize every map from their previous shared Strength. Only Phase remains shared. Dialog edits remain drafts until Save; Cancel/Escape discard them, and Reset restores the available maps’ frequencies and strengths, plus the shared Phase setting. Drawing Undo/Redo retains personal rules and the independent per-map frequency and Strength tables. Projects and recipes retain effective rules and deterministic runtime; macro overrides do not replace preferences. Missing map versions in old Resonance recordings retain Diagonals, and missing Phase remains off. The obsolete `pattern` field is accepted only as inert metadata in old Resonance rules. Other Resonance field calculations remain unchanged. New live Cosmological empathy selections and saved preferences use the radial field. New project/recipe rules include `cosmicFieldVersion: 3`; version 2 retains the earlier clipped radial field and its neighbor transport, while old cosmic recordings without this marker retain the previous rounded-island field for deterministic replay. The retired `cosmicVersion` preference is discarded when upgrading preferences, while Strength, per-map frequency and Phase remain intact. The name and map ID stay unchanged.

Circular Empathy and Cosmological Empathy reverse the color ranking of the active palette order inside their existing fields. In Luminance, Cosmological Empathy gathers the darkest available colors at the center, like Circle (π). Circular Empathy keeps its frequency-dependent pattern with the color order flipped. New selections and migrated preferences use the reversed direction, and new projects and recipes record it as `reversePaletteOrder: true`. Older snapshots without the flag retain their original exchange direction.

The experimental Patterns controls, four named templates, icon, translations and field generator have been removed. Old preferences for that experiment migrate to Resonance while retaining explicit Strength and other profile settings. Old artwork/recipe checkpoints that require the removed experiment fail validation instead of silently replaying a different result. Existing Resonance projects, recipes and Studio playback remain supported.

Resonance settings share the Cracks dialog design: Frequency and Strength come first as full-width sliders with 24px handles and inline values, followed by Phase motion, then the available maps in a grid. Each button shows its name above its icon and uses the same name for accessibility and hover; a gold border/check marks the selected map. The body scrolls between a fixed header and footer. Save uses app gold, Cancel is neutral and Reset is a quiet text action. Initial focus stays on the title without highlighting a control. Map selection restores that map’s Frequency and Strength in the draft.

Dialog Save applies working rules; see the [profile saving policy](#saving-exporting-and-copying-profiles) for reopening. Per-map frequency/strength tables are separate preference fields.

## 7. Additional systems

### Palette remapping

The application remaps palette indices to preserve visible colors. When a user changes the sorting method of a palette (e.g., from "Luminance" to "Reversed"):
1.  `applySortMethod` is triggered.
2.  The engine captures the exact Hex color of every tile on the board.
3.  The underlying palette arrays in `C.PALETTES` are sorted.
4.  **The Re-map:** The engine iterates through the board and finds the *new index* (`newK`) of the original color in the sorted palette. It updates the `k` property so the visual output remains identical while the internal logic adapts to the new order.

Selecting a different palette changes colors rather than preserving them. A group change uses palette-size adaptation as one history action; keep it separate from the sorting remap above.

### Input and interactions

Input is handled via a unified Pointer Event system supporting mouse and touch:
* **`pointerState`**: Tracks dragging, source indices for copying, and timers.
* **Brush Mode**: `isBrushModeOn` selects painting; `isContinuousBrushOn` adds line completion between successive anchors. Copy mode tracks a dragged source and applies it at the destination. Gesture cancellation and suppressed compatibility clicks prevent duplicate actions.
* **Symmetry**: Holding its control for 600 ms selects Kaleidoscope directly from any mode, including when Kaleidoscope is already selected. Releasing the hold does not advance the cycle. This also works on the mirrored Symmetry control in the brush picker; when that control shows Separators instead, holding it does not change symmetry. Ordinary taps still cycle modes and swipe up still turns symmetry off. Selecting symmetry does not paint or pause an ordinary running evolution; brush packets already record the expanded target cells for macro replay. All manual interactions automatically trigger the `getSymmetricIndices` helper to apply changes across the Vertical, Horizontal, Mandala, or Kaleidoscope axes.
* **Live brushes**: Painting, continuous lines, copying, rainbow, brush radius and symmetry work during simulation playback. A running simulation is not paused by drawing. Holding the board never clears the selected color or Rainbow; a held or slow-starting stroke keeps its ink and normal drawing/history behavior. While paused with no color or Rainbow selected, a 600 ms board hold opens the color picker and suppresses the release tap. While running, board holds do not open the picker. Clear the selection using the downward swipe on Color/brush. This is separate from holds on the Color control. Macro playback retains its existing full-screen tap behavior and accepts no live painting.
* **Gesture boundaries**: A control action, Pause, pointer cancellation/capture loss, blur or hiding the page finalizes an active brush gesture without adding a release tap. Secondary pointers cannot replace its owner. Wind exclusively receives board input while enabled; disabling it stops and commits every pending front before brush input resumes.
* **History boundaries:** The first painted sample of each live brush gesture checkpoints earlier simulation generations; the current segment owns the subsequent stroke and evolution. See [Undo and redo](#undo-and-redo). DLA crystal/empty-cell indexes synchronize after live brush samples and replayed strokes.

### Styling and animations (`styles.css`)

The app utilizes Tailwind CSS for utility classes, heavily customized with vanilla CSS in `styles.css`.
* **CSS Variables:** Global theme colors like `--gold` (`#FFD700`), `--sim-color`, and `--bg-color` are defined in the `:root`.
* **Glow Effects:** The `.glowing-border` and `.glowing-border-rainbow` classes use CSS `box-shadow` and `border-image` to create dynamic, breathing borders around the canvas based on the currently selected color.
* **Custom Animations:** Keyframes like `fadeInText`, `fadeOutText`, and `spin` are explicitly defined for splash screens and loading states, for interface transitions. Do not infer a fixed frame-rate guarantee from their presence.

## 8. Art logger and macro replay

### Recording and exports

`window.logArtEvent(eventName, details, forceLog)` appends session recipe events. A recipe begins with `INIT_STATE` containing board dimensions, palette, sorting, separators and compressed color indices. This compression is not a complete JSON project backup: it does not carry every tile field.

Live brush input emits `DRAW_STROKE` packets as pointer events paint, using the existing generation tags during discrete simulations and timestamps during breathing. Each packet contains the complete brush footprint, including targeted cells whose color already matched. Simulation changes outside the footprint never enter a brush packet. Each packet visits only brush targets; the first painted sample separately captures the live simulation history boundary, rather than copying the board for every packet; DLA separately rebuilds its crystal indexes after a sample. The existing array format is retained; copied protected cells may additionally specify `isGold: true`. Missing `isGold` retains the legacy unprotected-cell behavior. Even a stroke that leaves the original board visually unchanged is recorded and receives a history entry, so its paint intent survives replay on a different board and can be removed/restored by Undo/Redo. Running sessions likewise retain their brush intent when paused, including visual-only breathing sessions. Replay applies packets to the evolving board and retains the simulation/brush history boundaries instead of creating overlapping per-packet entries.

Brush motion records progressive samples even while paused. Paused groups use `BRUSH_START` / `BRUSH_END` version 1 around `DRAW_STROKE` arrays and remain one Undo action. Older recipes with one ungrouped `DRAW_STROKE` per gesture still replay in the same format. `BRUSH_CHECKPOINT` / `BRUSH_CONTINUE` preserve live brush boundaries without resetting the generation counter; replay resumes a retained boundary before waiting for later generations.

Events carry timestamps, and generation-based actions include `[GEN:n]`. The logger records board strokes/diffs, palette and sorting changes, play, pause, single steps, live mode changes, Nudge timing and history metadata. Logging has some overhead and does not make the entire application allocation-free.

`PLAY` and `STEP FORWARD` include actual evolution rules. Game of Life and Chi Flow mode events also snapshot all three rule slots, the personal rules and source identities (`cycleSources`). The player injects the recorded values, so later edits to named presets do not silently change old journeys. Game of Life records optional `deadColor: "luminance"` in its rule snapshots for PLAY, STEP and mode changes, independently of optional genetics. Missing dead-color fields in old recipes always mean current-sort/index-zero, regardless of the viewer's preference. Default recordings keep their existing payload; unknown dead-color values are rejected before playback. Workspace settings use the optional `gameOfLifeDeadColor` field with the same legacy default.

Save the journey through the save modal, using `exportArtRecipeLog()`. Current TXT filenames use `Intuition_Path_<palette>_<line-count>.txt`. Save/Play long presses no longer export or reset the logger. `resetArtRecipeLog()` requires confirmation and a successful backup share/download flow before clearing the log and capturing a new start; cancelling sharing preserves the old log. See [Save, load and help](#save-load-and-help). New `INIT_STATE` records can also retain protected gold indices and a live simulation context (rules, generation and elapsed time).

### Playback and history compatibility

`onProjectFileSelected` recognizes settings TXT by its `FYI_SETTINGS_V1` header, routes other TXT to `parseMacroText`, and JSON to artwork restoration. Loading a macro exposes a play overlay and optional initial-palette override. The **Dimming** slider in Technicians’ **Macro** section controls the black overlay over the toolbar after playback begins: 0–100%, default 80%. It updates on input and saves the committed choice in browser-local storage (`colorGridMacroControlDimming`), independently of profiles and recipes. Freshly loaded macros still use the existing 95% waiting overlay. At zero dimming the overlay retains its existing input interception; changing appearance does not enable the covered controls. Invalid or unavailable storage uses 80%.

During macro playback with the Evolution controls visible, the drawer follows the active simulation’s button in the viewer’s current layout. It changes pages immediately, updates the pagination, and skips hidden controls. Returning from fullscreen shows the active simulation’s drawer.

Natural completion in macro fullscreen pauses and cleans up playback immediately, while retaining the final artwork fullscreen for **1,500 ms**. The activity indicator fades over 400 ms, followed by a 400 ms controls-return fade; the artwork is never covered by the black transition overlay for this natural ending. This presentation-only tail is cancellable and does not add recipe/logger events or simulation generations. Manual Stop, a board tap, artwork action, new file/playback or a native fullscreen exit cancels pending work so it cannot exit a later playback. Reduced motion skips fades while retaining the final-frame hold. Completion outside fullscreen keeps its immediate behavior. Wind fronts still settle before completion, as before. The browser controls its own native fullscreen transition.

- `parseHistoryMacro` handles `recipeVersion: 2`, using history action IDs/ranges to resolve Undo/Redo and restore the relevant settings.
- `parseLegacyMacroText` retains support for older recipes, including their UI-event folding and history behavior.
- `scheduleNextMacroStep` schedules time-based events; `gameLoop` consumes generation-based events when their target generation is reached.
- `applyMacroRules` restores rules before execution. `executeMacroAction` restores live mode transitions and logs replayed events without duplicating the underlying callback logs.

Version-2 history playback removes undone actions and their elapsed time. `HISTORY_SETTINGS` checkpoints are instantaneous. Redo relocates original commands while preserving internal brush, Wind and simulation timing; time spent deciding before Undo/Redo is omitted. Normal idle caps, generation targets and legacy non-history parsing remain intact. The original logger text is not rewritten by this timeline resolution. With a viewer-selected opening palette, playback tracks the recorded palette independently of the active one. A HISTORY_SETTINGS checkpoint that repeats the previous recorded palette keeps the current effective palette; a genuinely different recorded checkpoint still restores that palette. Every explicit Palette Change executes even when it names the original opening palette. INIT_STATE and legacy full-board ISLANDS_INIT anchor recorded provenance; session-only Islands records do not. Context resets on file replacement, Stop/completion and a new playback, but not on pause/resume. Without an opening override, or without a known recorded anchor, restoration retains its original behavior. This is a playback-only interpretation: no logger payload, queue action or file format is rewritten.

Game of Life and Chi Flow begin their macro-driven loop on an animation frame so the queue advances beyond PLAY before generation one. This preserves mode events recorded at that first generation. Ordinary manual Play remains immediate.

Macro playback must not persist recorded startup, cycle/Yours or Nudge choices into user preferences. Actual rules determine evolution behavior; preset names and source metadata support UI reconstruction. Old mode IDs, missing metadata and historical Off events must remain readable even though live cycles now skip Off.

Replay preserves operations, effective rules and generation targets. Determinism is engine-specific: Islands, versioned Cracks and Resonance serialize their random/runtime cursor; DLA, stochastic Chi ignition, erosion, spatial random choices and random Breathe rhythms do not share a universal saved seed. Wind is not promised pixel-identical. A recipe is not an exact image backup.

`DRAW_STROKE` can explicitly retain `isGold: true`; a missing gold flag means false for compatibility. Together with optional `INIT_STATE.gold`, this is richer than a color-index-only recording but is not a complete restoration of every historical tile field.

### Fullscreen playback activity

The technician menu has an opt-in **Display Icon During Macro** switch, off by default. It is a device-local display preference, outside profiles and recipes. During fullscreen macro playback, a compact read-only panel keeps **the running simulation’s current control icon** as its main entry. Drawing, sorting, palette changes, color operations, Wind, contours, resizing, separators and Undo/Redo appear as up to three small transient symbols in a reserved group beside the centered primary icon. Each symbol pulses briefly and expires after 1.4 seconds; repeated actions reuse their place and refresh their lifetime, with no growing queue. Drawing uses a triangle, and resizing uses plus/minus with before/after dimensions in its accessible label and hover title. Other symbols capture their actual control icon, including the selected sorting method. Engine-mode changes update the primary simulation icon. Geometry patterns such as Tangent Circles show their own button symbol, including when moved to a different drawer. When no engine is running, the latest visible action remains the main entry. There are no previous/upcoming rows, Now/Later headings, secondary text captions or generation counts. The fullscreen activity container starts 20px below the board on mobile and 58px below it on desktop/tablet, retaining safe-area and available-space checks. Icons crossfade over 250 ms in the same position, without translation or layout changes. Rapid updates replace the incoming content instead of queuing animations; at most two layers overlap during a fade. Reduced motion switches instantly and shows secondary symbols without pulsing. Bookkeeping, Pause and settings-change events stay hidden; current engine state still determines the primary icon. Its icon follows the control's actual selected SVG and resolved SVG paints/visibility, including live mode changes (for example erosion type, Resonance map or Nudge direction). Outgoing icons are frozen snapshots, so switching the control does not change an icon already fading out. These are presentation filters only: all recorded commands still execute and log normally.

`js/macro-activity.js` observes executed commands, recovers only the latest visible executed action when enabled mid-play, and samples existing playback state at 10 Hz only while enabled during playback. It never writes the logger, artwork, history, simulation clocks or recipe queue. The icon-only panel is fixed outside the app shell and centered **below** the board on desktop, tablet and mobile, including Hebrew. It has no visible text or top/bottom rules; localized action names remain as accessible labels. The primary 24px symbol stays centered even while side signals appear. It reserves clearance for the fullscreen gallery frame and the bottom safe area, and hides when the relevant free space is insufficient. Toggling it never moves or resizes the board. Completion, Stop and file replacement clear the panel. Existing playback and file formats remain unchanged.

### Input and interruption

Manual canvas painting is blocked while a macro is loaded or playing. Board clicks during playback can switch fullscreen presentation. Loading a macro pauses an existing evolution first.

Stopping or completing a macro releases its control-panel overlay independently of fullscreen animations. If a board transition is already running, fullscreen exits immediately; otherwise the usual exit animation remains. A pending fullscreen-entry callback does nothing after playback has stopped, and an exit callback never re-enters fullscreen after Escape.

`tools/check-macro-overlay.mjs` checks real TXT loading, completion before/during/after fullscreen entry, manual Stop and Escape during exit on desktop and mobile, plus drawer following for legacy and version-2 recipes, Undo/Redo and the first Random click after cleanup.

`armSimulation` can cancel a loaded macro when the user manually arms an evolution while paused. Playback sets `isExecutingMacroCommand` to bypass that kill switch and suppress duplicate logging. Do not assume every possible button interaction cancels a running macro; check the handler and its playback guards.

## FYI installation and offline use

The technician menu's **Branches** section links to the public Vercel versions of **Work**, **Baby mode** and **Main**. Each opens in a separate tab; it does not replace the current board or transfer artwork/settings between the different origins. Baby mode remains on its separate Git branch.

Install FYI from Safari on iPhone (Share → Add to Home Screen) or Chrome on Android (Install app / Add to home screen), subject to browser support. Open it online once and allow offline resources to finish downloading before disconnecting. Service-worker registration requires a secure context such as HTTPS or a suitable local development origin. No store or application backend is required.

The checked-in manifest uses FYI eclipse icon assets. A Vercel build with `VERCEL_GIT_COMMIT_REF=work` produces **FYI Work** and substitutes the social-preview icon; social sharing metadata remains separate. A Vercel build for `experiment/simulation-layout` produces **FYI Sandbox** with a lilac orbit for the browser tab and home screen. Set `VERCEL_GIT_COMMIT_REF` explicitly to preview either variant locally.

Updates are offered through an **Update** control and wait for explicit acceptance before reloading. Export artwork first. Technicians also has an **Update** action at the top. It reports the result in the menu and reloads through ordinary startup only when an update installs. Preferences remain stored; browser and installed-app storage may be separate on iOS, so use settings TXT and project exports for transfers. Offline cache stores app assets, not a backup of the current drawing.

The worker caches listed same-origin app assets, ignores unrelated requests and non-GET requests, and scopes old-cache cleanup to its URL path. Installation requires a complete snapshot; failed installation discards only the incomplete new cache. Styling and boot scripts are local. `js/pwa.js` controls the update prompt, while `tools/update-pwa-cache.mjs` generates the asset list and content-based version. See the maintenance instructions before regenerating it.

## Local development and maintenance

### Serving and build scope

The application is HTML/CSS with browser ES modules. There is no root `package.json` or `npm start` script. Serve the repository through a static HTTP server, for example `python3 -m http.server 8000` when Python is available, and open the root app page. Do not rely on `file://` for module/PWA development.

`node tools/build-vercel.mjs` writes `dist/` and builds both the app and Studio; it has no app-only flag. `vercel.json` selects this build/output directory. `VERCEL_GIT_COMMIT_REF=work` chooses the Work branding; an unspecified or other branch value uses production branding. Treat this as a shared build, not an app-only check.

After changing app assets or the worker, `node tools/update-pwa-cache.mjs` rewrites `service-worker.js` with a generated asset list and hash. It is a write operation. A README-only edit does not require regeneration because README files are not cached assets. Review generated changes and the PWA checks when assets change.

### App-only Node tests

`node --test tests/*.test.mjs` is the full root suite, not an app-only selection: `studio-link.test.mjs` covers the Studio integration and `deployment-icons.test.mjs` invokes the shared build. For app-focused Node checks excluding those paths, use Bash:

```bash
app_tests=()
for test_file in tests/*.test.mjs; do
  case "$test_file" in
    tests/studio-*|tests/deployment-icons.test.mjs) continue ;;
  esac
  app_tests+=("$test_file")
done
node --test "${app_tests[@]}"
```

Revisit the exclusions when new tests are added; do not rely on a fixed test-file count. PWA tests still inspect the app asset list, including its integration-link asset, without running the video system. Some tests exercise extracted source through a VM or inspect source structure; they are not all browser end-to-end tests.

### Focused browser checks

Browser scripts require Playwright and Chromium, support `PLAYWRIGHT_MODULE` / `CHROMIUM_PATH` overrides, and serve a prepared `dist/`. The existing build that supplies that directory is shared as described above. Choose the relevant check rather than treating every tool as an app-only build command:

| Area | Examples |
| --- | --- |
| First interaction, Create / Evolve, Evolution initialization through Mine and Origin, toolbar holds and the startup switch | `tools/check-opening-choice.mjs` |
| Technicians Update against real service workers, offline and incomplete installs, and the existing confirmation banner | `OPENING_UPDATE_ONLY=1 node tools/check-opening-choice.mjs` (after building) |
| Browser-local compact color-picker experiment: full palettes, pointer preview/drag/cancel, keyboard, Rainbow, paging restoration, reload and profile independence | `tools/check-compact-color-picker.mjs` |
| Opening-palette history policy: raw/resolved Undo/Redo, legacy checkpoints, real palette switches and playback lifecycle | `tools/check-macro-palette-context.mjs` (optional `PALETTE_RECIPE` runs the reported full-file regression) |
| Real file import, opening-palette catalogue, drawing Undo, explicit changes and file replacement on desktop/English and touch/Hebrew | `tools/check-macro-palette-ui.mjs` |
| Natural fullscreen ending: frozen final frame, hold/fade timing, no-black artwork, reduced motion, native/CSS fullscreen, Stop/Escape and replacement playback cancellation | `tools/check-macro-ending.mjs` |
| Fullscreen macro activity: opt-in, desktop/mobile geometry, action filtering, space limits, Stop and replay equivalence | `tools/check-macro-activity.mjs` |
| Macro activity mode icons, frozen outgoing snapshots, gradients, crossfade opacity, rapid bursts and reduced motion | `tools/check-macro-activity-icons.mjs` |
| Geometric Flow, Breathe and always-visible Living network: persistence, profiles, map visibility and recipe replay | `tools/check-experimental-simulations.mjs` |
| Profiles and settings sessions | `tools/check-profile-sessions.mjs` |
| Save and panel switch hidden during playback, stable layout, blocked gestures, pending transitions and macro completion | `tools/check-mode-switch-playback.mjs` |
| Two-stage simulation hold: 600ms reset, 1200ms help, inactive/active choices, preserved controls, release suppression and recorded replay | `tools/check-evolution-hold-reset.mjs` |
| Session mode memory: default Off, all inactive symbols, recall/Off, live handoffs, Wind, old/new recipe independence and reset/reload | `tools/check-evolution-mode-memory.mjs` |
| Evolution map colors, gold playback, reload and legacy theme migration | `tools/check-simulation-themes.mjs` |
| Go Dark in both panels, pointer/touch holds, shared initialization, Visit somewhere swipe equivalence, Undo/Redo, exported recipe replay and live-playback guard | `tools/check-go-dark-control.mjs` |
| Resize, drawing, Undo/Redo and recipe replay | `tools/check-resize-undo.mjs` |
| Cracks growth-area drafts, presets, material interaction, profiles and replay | `tools/check-cracks-area.mjs` |
| Legacy independent-selection compatibility: old profile/settings migration, old/new recipes, settings, cycles and history | `tools/check-preset-rollback.mjs` |
| Cracks paused/live button cycles, settings synchronization, history and recipe replay | `tools/check-cracks-cycle.mjs` |
| DLA resizing, exhausted growth, Contours, Undo/Redo and logger replay | `tools/check-dla-history.mjs` |
| Symmetry hold, mirrored controls, eight-way painting and recipe replay | `tools/check-symmetry-hold.mjs` |
| Brush geometry/navigation and live Undo | `tools/check-brush-picker.mjs`, `tools/check-brush-picker-navigation.mjs`, `tools/check-live-brush-undo.mjs` |
| Palette controls and transitions | `tools/check-palette-cards.mjs`, `tools/check-palette-hold-colors.mjs`, `tools/check-color-page-swipe.mjs`, `tools/check-picker-dialog-transition.mjs` |
| Game of Life / Chi preset swipes: modal-Save equivalence, all shortcut positions, live rules, profiles and replay | `tools/check-preset-swipes.mjs` (`PRESET_LANG` filters languages) |
| Magnet anchor buttons: draft Save/Cancel, all three choices, native mouse/touch drawing, live changes, Undo/Redo, new/legacy replay and profile isolation | `tools/check-magnet-anchor-limit.mjs` |
| Magnet six types and four-mode cycle: draft Save/Cancel, disabled combined sampling, 600-anchor defaults, icons, live changes and new/legacy replay | `tools/check-magnet-combined-field.mjs` |
| Shared Turbine 2 optimization: native painting, sorting, Undo/Redo and cross-engine replay for Gravity and legacy Spiral, with controlled clock/RNG | `tools/check-turbine2-performance.mjs` |
| Magnet exact spatial lookup: live mouse/touch drawing, sorting, Undo/Redo, and cross-engine replay (optional `MAGNET_BASELINE_FILE` points to an older engine) | `tools/check-magnet-spatial.mjs` |
| Magnet darkest-by-Luminance anchor: drafts, disabled manual controls, sorting, profiles, Undo/Redo and new/legacy/live macro replay | `tools/check-magnet-anchor.mjs` |
| Game of Life genetics and dead color: independent drafts, narrow layouts, cycles, profiles, Undo/Redo and real logger-to-macro replay | `tools/check-gol-genetics.mjs` |
| Cracks growth, brush, reset and session seed | `tools/check-cracks.mjs`, `tools/check-cracks-brush.mjs`, `tools/check-cracks-reset.mjs`, `tools/check-cracks-session-seed.mjs` |
| Settings entry focus and keyboard navigation | `tools/check-settings-focus.mjs` |
| Spiral Turbine performance: old/new engine comparison, live mouse/touch drawing, sorting, Undo/Redo and old/new macro playback | `tools/check-spiral-turbine.mjs` (optional `TURBINE_BASELINE_FILE`) |
| Spiral cycle, Tornado checkpoints, live switching and recipe replay | `tools/check-spiral-cycle.mjs` (`SPIRAL_LANG` filters languages) |
| Turbine 2 and Circle: fixed rules, artwork, Undo/Redo and legacy Spiral replay | `tools/check-turbine2.mjs` (`TURBINE_LANG` filters languages) |
| Toolbar layout | `tools/check-evolution-drawer.mjs` |
| Dedicated Wind cycle, direct swipe-off, settings, mouse/touch, history and recipe replay | `tools/check-wind-button.mjs` |
| Brush / Wind Selector experiment, fixed slots, narrow viewports, history and recipe playback | `BRUSH_WIND_SELECTOR_ONLY=1 node tools/check-wind-button.mjs` |
| Brush toolbar size swipes/feedback, downward clearing and Wind exit across mouse/touch and languages | `tools/check-brush-toolbar-gestures.mjs` |
| Paused board holds retain selected color/Rainbow, slow strokes, Undo/Redo and macro replay; empty hold opens picker and downward Color swipe clears ink | `tools/check-grid-hold.mjs` |
| Wind exit through Color/brush, disabled Symmetry, keyboard/touch gestures and restored brush choices | `tools/check-wind-disabled-controls.mjs` |
| Contours/Separators utility swap, independent Symmetry, pointer/touch, settings, history and macro replay | `tools/check-contour-utility.mjs` |
| Cracks/Contours separation, independent settings and legacy recordings | `tools/check-contour-separation.mjs` |
| Brightness history and mid-run macros | `tools/check-brightness-undo.mjs`, `tools/check-midrun-macro.mjs`, `tools/check-nudge-cycle.mjs`, `tools/check-nudge-legacy.mjs` |
| Circular modes: eight-mode cycle, source settings, saved map preferences, live handoffs and replay | `tools/check-vortices-cycle.mjs` |
| Technician mode layout: moving, reordering, parked modes, persisted import/export, and recipe replay | `tools/check-simulation-mode-layout.mjs` |
| Color Vortices/Oil presets: all five choices, manual/custom matching, Cancel/Reset/Save, unchanged artwork and live macro replay in desktop/touch | `tools/check-fluid-presets.mjs` (`FLUID_PRESETS_LAYOUT_ONLY=1` skips live playback) |
| Living network: native painting/sort, settings drafts, checkpoint/history, mixed and resize recipes, profiles and touch | `tools/check-network.mjs` (`NETWORK_VISUAL_ONLY=1` / `NETWORK_SETTINGS_ONLY=1` / `NETWORK_BACKGROUND_ONLY=1` / `NETWORK_SPATIAL_ONLY=1`) |
| Oil: conservative droplets, native painting, settings, history, mixed/resize recipes and profile reload | `tools/check-oil.mjs` |
| Color Vortices: native mouse/touch painting, sorting, draft settings, cold checkpoints, history, macro replay and profile reload | `tools/check-ink.mjs` |
| Resonance maps and compatibility | `tools/check-cymatics.mjs` |

The Spiral cycle check accepts `SPIRAL_BASELINE` pointing to a pre-change checkout such as `049a0f8` to capture pre-change recipe results, then compares their playback with the current app under controlled random/time inputs. It covers every previous Spiral mode, including retired Vortex and Turbine 2. Without that option it checks the current controls, new logger/player round trips, history and saved preferences.

The Resonance browser check covers languages/viewports, live map changes, drawing, Undo/Redo, JSON and recipe replay. `CYMATICS_LAYOUT_ONLY=1` checks the settings hierarchy, map symbols and real pointer/touch slider dragging. `CYMATICS_DEFAULT_ONLY=1`, `CYMATICS_FREQUENCY_ONLY=1` and `CYMATICS_CYCLE_ONLY=1` select focused flows; `CYMATICS_STRENGTH_ONLY=1` checks independent strengths, drafts/Reset, cycling, live saves, history, project/macro replay and profile reload. `CYMATICS_CIRCLE_ONLY=1` checks whole-board circular settling, exterior movement and exact new-circle replay. `CYMATICS_ORGANIC_ONLY=1` checks Clouds/Cosmological empathy, frequency changes and round trips; `CYMATICS_LANG` filters languages. `CRACKS_SETTINGS_ONLY=1` limits `check-cracks.mjs` to settings drafts, controls, Save/Cancel/Reset, layout and focus; `CRACKS_LANG` filters languages. The Cracks session-seed check also supports `CRACKS_SEED_LANG`.

`check-contour-separation.mjs` captures journeys from commit `be7b937` before separation and replays them with the current build, including old shared-mode runs and non-history Contours logs. `CONTOUR_RECORD_ONLY=1` captures only the baseline fixtures, and `CONTOUR_LANG` selects one language. It also verifies one-pass equivalence, independent settings, Undo/Redo, running-engine interruption and new macro playback.

The preset rollback check includes real recipe/profile fixtures recorded with commit `91e8d2a`; its browser RNG is fixed per Single step solely to compare Chi replay reliably. `PRESET_CAPTURE_BASELINE` optionally points to that historical source checkout to regenerate those fixtures.

These commands describe available checks, not a claim that they have passed on a particular checkout. Browser/API behavior, install/share flows, accessibility and physical-device performance need their own verification.

### Maintenance checklist and boundaries

1. Keep internal IDs stable when renaming controls: Chi Flow uses `sandpile`, Resonance uses `cymatics`, and spiral IDs such as `left`/`black_hole` retain compatibility despite newer labels.
2. Record actual rules and generation targets for behavior changes; add replay handling alongside recording. Preserve legacy defaults and versioned runtimes rather than silently replaying another engine.
3. Keep artwork, user preferences and replay state distinct. Never persist a macro snapshot as a profile preference.
4. Check paused Off, live wraparound/handoffs, single step, modal cancellation, profile Save/reopen, source identities and Yours retention when changing controls.
5. Preserve tile/brush colors during sorting remaps and validate older JSON/TXT inputs. Settings TXT has structured validation before import; do not infer universal strict-schema or atomic validation for every JSON artwork field.
6. Run relevant Node checks and the affected touch/mouse paths in a browser. Snapshots, copied boards, PRNG state and reusable buffers have different costs; measure large-board performance rather than promising zero allocation or a fixed FPS. Activity/steps, rendering effects and history add work.
7. Keep interaction and architecture documentation consistent, including the [quick guide](README-QUICK.md) when it is within the change's scope. Update all four languages for user-facing text. Preserve unrelated documentation.
