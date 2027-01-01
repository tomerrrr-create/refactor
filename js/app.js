import { snapshotTuringRuntime, TURING_INTRO_VERSION } from './simulations/turing.js';
import {createPulseState,restorePulseState,runPulseSparksGeneration,INITIAL_PULSE_RULES,LOTUS_TRAIL_VERSION,PULSE_CYCLE_VERSION,PULSE_PRESET_CYCLE,pulseSnapshotCycleIndex,createPulseCycle,validatePulseCycle,pulsePresetForRules,isPulseEmissionInterval,PULSE_NEIGHBOR_OPTIONS,pulseNeighborPreference,pulseUsesSeed,validatePulsePreferences,validatePulseSnapshot,pulseSlotControls,capturePulseCycleSlot} from './simulations/pulse-sparks.js';
import {createPulseSettingsDialog,setPulseCycleGlyph} from './pulse-settings-dialog.js';
import {createTreeGrowthDebug} from './tree-growth-debug.js';
import {TREE_MODES,DEFAULT_TREE_CYCLE_MODE,treeCycleModes,DEFAULT_TREE_RULES,validateTreeRules,validateTreePreferences,treeModeRules,selectTreePreferencesMode,updateTreePreferences} from './tree-settings.js';
import {createTreeState,createTreeSession,restoreTreeState,validateTreeSnapshot,runTreeGeneration,queueTreeGrowth} from './simulations/tree.js';
import {createTreeSettingsDialog} from './tree-settings-dialog.js';
import {createLuminanceAnchorPreference} from './luminance-anchor-preference.js';
import {MAGNET_CYCLE,isCombinedMagnetMode} from './magnet-modes.js';
import {createExperimentalSimulationFlags,initializeExperimentalSimulationControls} from './experimental-simulations.js';
import {FIBONACCI_MODES,isRecursiveFibonacciMode,DEFAULT_CORNER_ROUNDNESS,isCornerRoundness,setCornerRoundness,DEFAULT_BLOOM_ROTATION,isBloomRotation,getBloomRotation,setBloomRotation,DEFAULT_FIBONACCI_COLOR_ADVANCE,DEFAULT_RECURSIVE_SPIRAL_SETTINGS,validateRecursiveSpiralSettings,applyRecursiveSpiralSettings,isFibonacciColorAdvance,normalizeFibonacciColorAdvance,createFibonacciState,setFibonacciMode,validateFibonacciState,runFibonacciGeneration} from './simulations/fibonacci.js';
import { setGoldenWaveSources, setGoldenWaveNeighbors, setGoldenWaveWrap, isGoldenWaveSourceCount } from './simulations/golden-waves.js';
import {CLASSIC_CRYSTAL_SETTINGS,DEFAULT_CRYSTAL_PREFERENCES,validateCrystalSettings} from './simulations/fibonacci-crystal.js';
import { DEFAULT_MAP_PREFERENCES, addVoronoiSeed, seedFibonacciMap, validateMapSettings } from './simulations/fibonacci-maps.js';
import { restorePatternGrowthPreference } from './simulations/pattern-growth.js';
import { automaticNudgeInterval, DEFAULT_NUDGE_INTERVAL, isNudgeInterval, loadNudgeSettings } from './nudge-settings.js';
import {DEFAULT_NETWORK_PREFERENCES,validateNetworkRules,createNetworkState,restoreNetworkState,validateNetworkSnapshot,runNetworkGeneration} from './simulations/network.js';
import {createNetworkSettingsDialog} from './network-settings-dialog.js';
import {INITIAL_OIL_RULES,validateOilRules,createOilState,restoreOilState,validateOilSnapshot,runOilGeneration} from './simulations/oil.js';
import {DEFAULT_INK_PREFERENCES,validateInkRules,createInkState,restoreInkState,validateInkSnapshot,runInkGeneration} from './simulations/ink.js';
import {createInkSettingsDialog} from './ink-settings-dialog.js';
import { createMacroEnding } from './macro-ending.js';
import { DEFAULT_MAGNET_ANCHOR_LIMIT, DEFAULT_MAGNET_ANCHOR_PREFERENCE, MAGNET_ANCHOR_LIMITS, validateMagnetAnchorLimit, recordedMagnetAnchorLimit, recordedMagnetCombinedField, magnetRecordingRules } from './magnet-anchor-limit.js';
import { GRAVITY_DIRECTIONS, LINE_GRAVITY_MODES, GRAVITY_CYCLE_VERSION, loadGravityCycle, nextGravityMode, saveGravityCycle } from './gravity-cycle.js';
import { createMacroPaletteContext } from './macro-palette-context.js';
import {COLOR_VORTICES_CYCLE,FLUID_PRESETS,fluidPresetCopy,matchingFluidPreset} from './fluid-presets.js';
import {CIRCULAR_TOOLBAR_MODES,VORTICES_MODES,VORTICES_SETTINGS_ENTRY_MODES,RESONANCE_MAPS,vorticesModeFor,loadVorticesCycle,persistVorticesCycle,nextVorticesMode} from './vortices-modes.js';
import {createVorticesCycleDialog} from './vortices-cycle-dialog.js';
import {createEvolutionModeMemory,defaultEvolutionCycleMode} from './evolution-mode-memory.js';
import { createMacroActivity, captureMacroActivityIcon } from './macro-activity.js';
import { createEvolutionPrepareStrip, createSortStripPreference } from './evolution-prepare-strip.js';
import { MODE_LAYOUT_KEY, MODE_FAMILIES, MODE_FAMILY_IDS, LAYOUT_MODES, createModeLayout, loadModeLayout, validateModeLayout, nextLayoutMode, modeLayoutIcon } from './simulation-mode-layout.js';
import { createSimulationModeEditor } from './simulation-mode-editor.js';
import {DEFAULT_CONTOUR_ACTION_RULES,validateContourActionRules} from './contour-action-settings.js';
import {CYMATICS_RESONANCE_MAPS,INITIAL_CYMATICS_FREQUENCIES,INITIAL_CYMATICS_RULES,validateCymaticsRules,createCymaticsFrequencies,rememberCymaticsFrequency,createCymaticsStrengths,rememberCymaticsStrength,selectCymaticsMap} from './cymatics-settings.js';
import {POLYRHYTHM_PRESETS,POLYRHYTHM_CYCLE,DEFAULT_POLYRHYTHM_ROTATION,createPolyrhythmState,restorePolyrhythmState,runPolyrhythmGeneration,
    polyrhythmStateRatio,polyrhythmRotationPeriod,samePolyrhythmRatio,samePolyrhythmRotation,validatePolyrhythmCycle,
    DEFAULT_POLYRHYTHM_BLOCK_GROUPS,validatePolyrhythmBlockGroups,resolvePolyrhythmBlockGroups,polyrhythmGroupRotation,polyrhythmUnifiedBlockGroup} from './simulations/polyrhythm.js';
import {createPolyrhythmSettingsDialog,showPolyrhythmCycleIcon} from './polyrhythm-settings-dialog.js';
import {createCymaticsState,restoreCymaticsState,validateCymaticsSnapshot,runCymaticsGeneration} from './simulations/cymatics.js';
import {createCymaticsSettingsDialog} from './cymatics-settings-dialog.js';
import {EVOLUTION_CATALOG,DEFAULT_EVOLUTION_SLOTS,DEFAULT_EVOLUTION_LAYOUT,validateEvolutionSlots,placePolyrhythmCircles,PATTERN_EVOLUTIONS,TESSELLATION_MODES,isPatternEvolution,restoreTessellationModes} from './evolution-drawer-settings.js';
import {createEvolutionDrawer} from './evolution-drawer.js';
import { CONTOUR_LINE_COLORS, CRYSTAL_PATHS_ICON_PATH, INITIAL_CRACKS_GROWTH, validateCracksBrush, DEFAULT_CRACKS_MATERIAL, validateCracksMaterial, DEFAULT_CRACKS_GROWTH, validateCracksGrowth } from './cracks-settings.js';
import { createCracksState, createCracksSession, restoreCracksState, runCracksGeneration, queueCracksGrowth, prepareCracksResume } from './simulations/cracks.js';
import { getBrushTiles, BRUSH_SIZES, BRUSH_SHAPES, brushSizeLabel } from './brush-footprint.js';
import { capturePaletteColors, showPaletteColorTransition, clearPaletteColorTransition } from './palette-color-transition.js';
import { loadStartupProfile, saveStartupProfile } from './startup-profile.js';
import { loadInterfaceZoom, saveInterfaceZoom } from './interface-zoom.js';
import { openStudio } from './studio-link.js';
import { createWindSettingsDialog, loadWindSettings, saveWindSettings, selectWindMode, nextWindEffect, createWindModeIcon, DEFAULT_WIND_SETTINGS } from './wind-settings.js';
import { createWindPainter, applyWindCell } from './wind-paint.js';
import { recordWindWave, isWindCommand, validateWindCommand, prepareWindMacro, createWindReplay } from './wind-recording.js';
import { DEFAULT_EVOLUTION_TUNING, INITIAL_EVOLUTION_TUNING, validateEvolutionTuning } from './evolution-tuning.js';
import { initializeSimulationTheme, getSimulationTheme, applySimulationTheme, SIMULATION_PLAYBACK_THEME, setSimulationRunning } from './simulation-theme.js';
import { initializeOpeningChoice, revealOpeningWorkspace, takeOpeningUpdateMode } from './opening-choice.js';
import { initializeIntroPreferences, createStartupIntro, tutorialGravityRanks } from './startup-intro.js';
import { resetOpeningMode, resetFromOpeningEvolution } from './app-reset.js';
import { prepareDisplayCanvas } from './display-canvas.js';
import { createIslandsSession, restoreIslandsSession, runIslandsGeneration, recordIslandsBoard, restoreIslandsBoard } from './simulations/islands.js';
import { LEGACY_LINE_GRAVITY_STRENGTH } from './simulations/line-gravity.js';
import { POLYGON_CIRCULATION_MODES, currentPolygonFlowMode, normalizePolygonFlowPhase, restorePolygonFlowPhase } from './simulations/polygon-circulation.js';
import { DEFAULT_GEOMETRIC_FLOW_CYCLE, EXPANDED_GEOMETRIC_FLOW_CYCLE, GEOMETRIC_FLOW_MOVED_MODES, GEOMETRIC_FLOW_MODES, loadGeometricFlowCycle, nextGeometricFlowMode, orderGeometricFlowModes, persistGeometricFlowCycle } from './geometric-flow-cycle.js';
import { loadResonanceCycle, orderResonanceCycle, persistResonanceCycle } from './resonance-cycle.js';
import { parseSeparatorWidth } from './separator-recording.js';
import { RELATIVE_SEPARATOR_LEVELS, relativeSeparatorLevel, relativeSeparatorWidth } from './relative-separators.js';
import { DEFAULT_SEPARATOR_CYCLE, normalizeSeparatorCycle, nextSeparatorWidth, availableSeparatorCycle } from './separator-cycle.js';
import { createSoftBloom, compositeSoftBloom, DEFAULT_SOFT_BLOOM, DEFAULT_BLOOM_INTENSITY, normalizeBloomIntensity, resolveSavedBloom } from './soft-bloom.js';
import { restoreErosionRules, recordErosionRules } from './erosion-settings.js';
import { initializeProfileControls } from './profile-controls.js';
import { loadProfileStartup, readProfileFile, serializeProfileFile } from './profile-state.js';
import { DEFAULT_SMOOTH_RENDERING, loadSmoothRendering, persistSmoothRendering, isSmoothDisplayAvailable } from './smooth-rendering-settings.js';
import { getPaletteDisplayName } from './palette-display-names.js';
import { showSettingsImportTransition } from './settings-import-transition.js';
import { updateRainbowFrame } from './rainbow-frame.js';
import { isWorkspaceSettingsText, loadWorkspaceSettings, persistWorkspaceSettings, migrateEvolutionSelections } from './workspace-settings.js';
import { resolveChiReach } from './chi-reach.js';
// js/app.js

import { loadEvolutionCycle, persistEvolutionCycle, normalizeEvolutionCycle, normalizeCycleSources, loadCycleIdentity } from './evolution-cycle-settings.js';
import {createPulseControlPresets,validatePulseControlPresets} from './pulse-control-presets.js';
import { bindPickerGestures } from './picker-gestures.js';
import { createEvolutionExplanation } from './evolution-explanation.js';
import { capturePaletteGroupBoard, showPaletteGroupTransition } from './palette-group-transition.js';
import { SORT_MODES, normalizeSortMethod, adjustBrightness, hexToRgb, lerp, sortColorsArray, firstLuminanceIndex, getRelativeLuminance } from './colors.js';
import { sortCataloguePalette } from './palette-sort.js';
import { getText, setCurrentLang, initializeLanguage, getCurrentLang, getAvailableLangs, translations, onLanguageChange } from './i18n.js';
import * as C from './constants.js';
import * as Simulations from './simulations.js';
import { magnetAnchorIndex } from './magnet-anchor.js';
import { dom } from './dom-elements.js';
import { initializeModals } from './ui-modals.js';
import { initializeSimulationSettingsHelp } from './simulation-settings-help.js';
import { initializeBrushPickerNavigation } from './brush-picker-navigation.js';
import { DEFAULT_SIM_INIT, loadSimInit, persistSimInit } from './sim-init-settings.js';
import { loadSortCycle, persistSortCycle, normalizeSortCycle, nextSortMethod, sortCycleWithInactive } from './sort-cycle-settings.js';
import { loadStartup, persistStartup, normalizeStartup, fitStartupSeparator, resolveStartupPaletteIndex } from './startup-settings.js';


(function() {
      let canvas, ctx;
      let interfaceZoom = loadInterfaceZoom();
      let boardState = []; 
      let simulationStartState = null; // For saving simulation history
      let liveWindSegmentStart = null;
      let simulationHasBrushInput = false;
      let replayBrushBefore = null;
      let islandsSession = null;
      let inkState=null,inkRules={...DEFAULT_INK_PREFERENCES},replayInkRules=null,inkSettingsUI=null;
      let vorticesEnabledModes=loadVorticesCycle();
      let geometricFlowCycle=loadGeometricFlowCycle();
      let gravityCycle=loadGravityCycle();
      let modeLayout = loadModeLayout(), modeLayoutUI;
      let resonanceCycle=loadResonanceCycle();
      let oilState=null,oilRules={...INITIAL_OIL_RULES},replayOilRules=null;
      let fibonacciState = null, fibonacciColorAdvance = DEFAULT_FIBONACCI_COLOR_ADVANCE;
      let fibonacciRecursiveSettings = DEFAULT_RECURSIVE_SPIRAL_SETTINGS;
      let fibonacciCornerRoundness = DEFAULT_CORNER_ROUNDNESS;
      let fibonacciBloomRotation = DEFAULT_BLOOM_ROTATION;
      let fibonacciSmartSources = true;
      let fibonacciSourceCount = 2;
      let fibonacciCrystalSettings = DEFAULT_CRYSTAL_PREFERENCES;
      let fibonacciMapSettings = { ...DEFAULT_MAP_PREFERENCES };
      let treeState=null,treeRules={...DEFAULT_TREE_RULES},replayTreeRules=null,replayTreeBrush=null,treeSettingsUI,treeGrowthDebug,lastTreeBrushKey='';
      let pulseState=null,pulseRules={...INITIAL_PULSE_RULES},replayPulseRules=null,pulseSettingsUI=null,pulseRulesFromArtwork=false;
      const defaultPulseCycle=createPulseCycle();
      let pulseCycle=createPulseCycle(),replayPulseCycleIndex=0;
      let pulseControlPresets=createPulseControlPresets();
      let networkState=null,networkRules={...DEFAULT_NETWORK_PREFERENCES},replayNetworkRules=null,networkSettingsUI=null;
      const defaultPolyrhythmCycle=validatePolyrhythmCycle(POLYRHYTHM_PRESETS);
      let polyrhythmSlots=defaultPolyrhythmCycle,polyrhythmIndex=POLYRHYTHM_CYCLE[0];
      let polyrhythmBlockGroups=DEFAULT_POLYRHYTHM_BLOCK_GROUPS;
      let polyrhythmState=null,polyrhythmPreviousColors=null,polyrhythmDisplayHistory=null,polyrhythmTransition=null;
      let polyrhythmPaletteFrameVisible=false;
      let cymaticsState=null,cymaticsRules={...INITIAL_CYMATICS_RULES},cymaticsFrequencies=createCymaticsFrequencies(),cymaticsStrengths=createCymaticsStrengths(),replayCymaticsRules=null,cymaticsSettingsUI=null;
      let evolutionTuning = validateEvolutionTuning(INITIAL_EVOLUTION_TUNING);
      
      const ANIMATION_DURATION = 200; // ms
      let animationLoopId = null;
// Preferences are independent of macro playback; replay never overwrites them.
const savedNudgeSettings = loadNudgeSettings();
let nudgeIntervalMs = savedNudgeSettings?.intervalMs ?? DEFAULT_NUDGE_INTERVAL;
let nudgeAuto = savedNudgeSettings?.auto ?? true;
let replayNudgeTiming = null;
let lastNudgeTime = -Infinity;

const liveNudgeTiming = { nudgeTimingVersion: 1, intervalMs: nudgeIntervalMs };

function persistNudgeSettings() {
    try {
        localStorage.setItem('colorGridNudge', JSON.stringify({ intervalMs: nudgeIntervalMs, auto: nudgeAuto }));
    } catch { /* Settings still apply for this session. */ }
}

function liveNudgeInterval() {
    return nudgeAuto ? automaticNudgeInterval(paletteLen()) : nudgeIntervalMs;
}

function recordNudgeIntervalChange(previous) {
    const intervalMs = liveNudgeInterval();
    if (intervalMs !== previous) window.logArtEvent('NUDGE_SPEED', JSON.stringify({ nudgeTimingVersion: 1, intervalMs }));
}

function setNudgePreferences({ intervalMs, auto }, persist = true) {
    if (!isNudgeInterval(intervalMs) || typeof auto !== 'boolean') throw new Error('Invalid Nudge settings');
    const previous = liveNudgeInterval();
    nudgeIntervalMs = intervalMs;
    nudgeAuto = auto;
    if (persist) persistNudgeSettings();
    recordNudgeIntervalChange(previous);
}

function setNudgeInterval(intervalMs, persist = true) {
    setNudgePreferences({ intervalMs, auto: false }, persist);
}

function setNudgeAuto(auto) {
    setNudgePreferences({ intervalMs: nudgeIntervalMs, auto });
}

function getNudgeTiming() {
    if (replayNudgeTiming) return replayNudgeTiming;
    liveNudgeTiming.intervalMs = liveNudgeInterval();
    return liveNudgeTiming;
}

function applyNudgeTiming(rulesStr) {
    if (rulesStr === 'No specific rules mapping') {
        // All unmarked recordings predate the fast experiment and use original frame counting.
        replayNudgeTiming = { intervalMs: 200, legacyFrames: true };
        return;
    }
    const timing = JSON.parse(rulesStr);
    if (!timing || timing.nudgeTimingVersion !== 1 || !isNudgeInterval(timing.intervalMs)) {
        throw new Error('Invalid Nudge timing');
    }
    replayNudgeTiming = { nudgeTimingVersion: 1, intervalMs: timing.intervalMs };
}
// --- Macro Replay System Variables ---
let macroActivity = null;
let macroQueue = [];
const macroPaletteContext = createMacroPaletteContext();
let currentGenerationCount = 0; // מונה דורות לסימולציה
let isMacroLoaded = false;
let isMacroPlaying = false;
let macroTimerId = null;
let currentMacroStep = 0;
let macroStartTime = 0;
let isExecutingMacroCommand = false; // דגל שמונע מה-Kill Switch להרוג את עצמו
let pendingMacroPalette = null; // שומר את הפלטה הזמנית למאקרו
let isSelectingMacroPalette = false; // דגל האם אנחנו בוחרים כעת פלטה למאקרו
let macroEnding = null;
let isMacroFullscreen = false; // דגל למצב מסך מלא של המאקרו




// --- Art Logger System (Session Recipe) ---
// --- TIMESTAMP ---

let artRecipeLog = [];
let nextHistoryActionId = 1;
let historyRecipeCursor = 0;

window.logArtEvent = function(eventName, details, forceLog = false) {
        // חוסמים כפילויות של פונקציות פנימיות בזמן שניגון המאקרו עובד, אלא אם זה דיווח יזום מהמאקרו עצמו
        if (isExecutingMacroCommand && !forceLog) return;
    
        const now = new Date();
        const timestamp = now.toTimeString().split(' ')[0] + '.' + String(now.getMilliseconds()).padStart(3, '0');
    
        // מערכת היברידית: אם אנחנו בסימולציה רצה (ולא Breathe), נוסיף חותמת דור
        let genTag = "";
        if (isLifePlaying && armedSimulation && armedSimulation !== 'breathe') {
            genTag = ` [GEN:${currentGenerationCount}]`;
        }
    
        artRecipeLog.push(`[${timestamp}]${genTag} ${eventName} -> ${details}`);
    if (typeof settingsProfiles !== 'undefined' && !isExecutingMacroCommand) settingsProfiles?.scheduleCapture();
    };


// ------------------------------------------
// --- NO TIMESTAMP ---
// --- Art Logger System (Session Recipe) NO---
// let artRecipeLog = [];
// let artStepCounter = 1; // מונה צעדים סידורי

// window.logArtEvent = function(eventName, details) {
//     artRecipeLog.push(`${artStepCounter}. ${eventName} -> ${details}`);
//     artStepCounter++; // קידום המונה לקראת הצעד הבא
// };
// ------------------------------------------


      // --- Breathe Animation State ---
      let isBreathing = false; // This variable is now effectively replaced by (isLifePlaying && armedSimulation === 'breathe')
      let breatheStartTime = 0;
      let randomBreatheSession = null;
      let breatheEvoMode = 'off'; // 'off', 'solo' or 'group'









      let currentSortIndex = 0;
      let sortCycleMethods = loadSortCycle();
      let sortStripAllMethods = false;
      let simulationStripAutoplay = false;
      let evolutionOrientedLayout = false;




// --- לוגיקת ניווט חכמה לפלטות (לפי קבוצות) ---

function getNextPaletteIndex(currentIndex) {
    // מציאת הקבוצה שאליה שייכת הפלטה הנוכחית
    const group = C.PALETTE_GROUPS.find(g => g.indexes.includes(currentIndex));
    
    // פולבאק למקרה שמשהו השתבש (התנהגות רגילה)
    if (!group || group.indexes.length === 0) {
        return (currentIndex + 1) % PALETTES.length; 
    }

    // מציאת המיקום שלנו בתוך הקבוצה ומעבר להבא (במעגל סגור)
    const posInGroup = group.indexes.indexOf(currentIndex);
    const nextPos = (posInGroup + 1) % group.indexes.length;
    return group.indexes[nextPos];
}

function getPrevPaletteIndex(currentIndex) {
    const group = C.PALETTE_GROUPS.find(g => g.indexes.includes(currentIndex));
    
    if (!group || group.indexes.length === 0) {
        return (currentIndex - 1 + PALETTES.length) % PALETTES.length;
    }

    const posInGroup = group.indexes.indexOf(currentIndex);
    const prevPos = (posInGroup - 1 + group.indexes.length) % group.indexes.length;
    return group.indexes[prevPos];
}

function getNextPaletteGroupIndex(currentIndex) {
    const groups = C.PALETTE_GROUPS.filter(group => group.id !== 'archive' && group.indexes.length);
    if (!groups.length) return currentIndex;
    const currentGroup = groups.findIndex(group => group.indexes.includes(currentIndex));
    return groups[(currentGroup + 1) % groups.length].indexes[0];
}


// --- מערכת מיון פלטות צבעים (Sorting Infrastructure) ---
      let currentSortMethod = 'luminance'; // שיטת המיון הפעילה כברירת מחדל
      const appliedPaletteSorts = new WeakMap();
      C.PALETTES.forEach(palette => {
          if (!palette.originalColors) {
              palette.originalColors = [...palette.colors]; 
          }
      });
      // --------------------------------------------------------

// --- שלב 2: לוגיקת המיפוי (Remapping) ---
function applySortMethod(newMethod) {
    newMethod = normalizeSortMethod(newMethod);
    if (currentSortMethod === newMethod) { updateSortButtonUI(); return; }
    window.logArtEvent('Sort by', newMethod); // תיעוד שינוי מיון

    const previous = palette();
    currentSortMethod = newMethod;
    updateSortButtonUI();
    const sorted = palette();
    const firstIndexByColor = new Map();
    sorted.forEach((color, index) => {
        if (!firstIndexByColor.has(color)) firstIndexByColor.set(color, index);
    });
    const remap = previous.map(color => firstIndexByColor.get(color));
    const newAnchorIndex = remap[magnetRules?.anchorColorIndex];
    if (newAnchorIndex !== undefined) magnetRules.anchorColorIndex = newAnchorIndex;
    for (const tile of boardState) {
        tile.k = remap[tile.k] ?? 0;
        tile.v = tile.k;
        if (tile.prevK !== null) tile.prevK = remap[tile.prevK] ?? null;
    }

    syncSelectedColorWithPalette();
    if (typeof renderColorPickerContent === 'function') renderColorPickerContent();
}
      // ------------------------------------------


      
      let gameOfLifeRules = cloneGameOfLifeRules(C.defaultGameOfLifeRules);
      let personalGameOfLifeRules = cloneGameOfLifeRules(gameOfLifeRules);
      let gameOfLifeMode = 'personal';
      const defaultGolCycle = [C.defaultGameOfLifeRules, C.GAME_OF_LIFE_PRESETS.btnGolPresetShuffle, C.GAME_OF_LIFE_PRESETS.btnGolPresetCoral];
      let gameOfLifeCycle = loadEvolutionCycle('colorGridGolCycleMembership', defaultGolCycle);
      let gameOfLifeSources;
const gameOfLifeIdentity = loadCycleIdentity('colorGridGolCycleMembershipIdentity', gameOfLifeCycle, C.GAME_OF_LIFE_PRESETS);
gameOfLifeSources = gameOfLifeIdentity.sources;
personalGameOfLifeRules = cloneGameOfLifeRules(gameOfLifeIdentity.yoursRules);
      gameOfLifeRules = cloneGameOfLifeRules(gameOfLifeCycle[0]);
      let gravitationalSortRules = { ...C.defaultGravitationalSortRules };
      let vorticesGravityRules = { direction:'turbine2', strength:.6 };
      let erosionRules = { ...C.defaultErosionRules };
      let dlaRules = { ...C.defaultDlaRules };
      let replayBrightnessPreferences = null;
      let contourActionRules = { ...DEFAULT_CONTOUR_ACTION_RULES };
      let contourMode = 'cracks', cracksState = null, replayCracksMaterial = null, replayCracksGrowth = null, replayCracksBrush = null, lastCracksBrushKey = '';
      let contourRules = { ...C.defaultContourRules, lineColor:'brush', growth:{...INITIAL_CRACKS_GROWTH} }; // <-- ADDED HERE
let spiralRules = { ...C.defaultSpiralRules };
const vorticesSpiralRules = { method: 'tornado', tornadoVersion: 3, tornadoFrame: 0 };
let magnetRules = { ...C.defaultMagnetRules };
let magnetAnchorLimit = DEFAULT_MAGNET_ANCHOR_PREFERENCE;
let replayMagnetAnchorLimit = null;
let replayMagnetCombinedField = null;
function effectiveMagnetCombinedField() { return replayMagnetCombinedField ?? isCombinedMagnetMode(magnetRules.method); }
function effectiveMagnetAnchorLimit() { return replayMagnetAnchorLimit ?? magnetAnchorLimit; }
function getMagnetRecordingRules() { return magnetRecordingRules(magnetRules, effectiveMagnetAnchorLimit(), effectiveMagnetCombinedField()); }
let chiFlowRules = cloneChiFlowRules(C.defaultChiFlowRules);
let personalChiFlowRules = cloneChiFlowRules(chiFlowRules);
let chiFlowMode = 'personal';
let tutorialChiFlowElectric = false;
function getActiveChiFlowRules() {
    return tutorialChiFlowElectric ? C.CHI_FLOW_PRESETS.Electric : chiFlowRules;
}
const defaultChiCycle = [C.defaultChiFlowRules, C.CHI_FLOW_PRESETS.Ripples, C.CHI_FLOW_PRESETS.Nova];
let chiFlowCycle = loadEvolutionCycle('colorGridChiCycleMembership', defaultChiCycle);
let chiFlowSources;
const chiFlowIdentity = loadCycleIdentity('colorGridChiCycleMembershipIdentity', chiFlowCycle, C.CHI_FLOW_PRESETS);
chiFlowSources = chiFlowIdentity.sources;
personalChiFlowRules = cloneChiFlowRules(chiFlowIdentity.yoursRules);
chiFlowRules = cloneChiFlowRules(chiFlowCycle[0]);
      let turingRules = { ...C.defaultTuringRules };
      let dlaState = null;
      let turingState = null;
      let replayTuringRules = null, replayTuringVersion = 1, replayTuringHistory = false;
      const turingHistoryKey = 'colorGridTuringRuntimeHistory';
      let turingRuntimeHistoryEnabled = false;
      try { turingRuntimeHistoryEnabled = localStorage.getItem(turingHistoryKey) === 'true'; } catch {}
      const turingHistoryRuntime = new WeakMap();
      let turingHistoryPreview = null;

      let activePaletteIndex = 0;
      let n = 7;
      let separatorPx = 2;
      let separatorCycle = [...DEFAULT_SEPARATOR_CYCLE];
      let isRelativeSeparatorMode = true;
      let selectedRelativeSeparator = relativeSeparatorLevel(separatorPx);
      let separatorIsSnapshot = false;
      let separatorBeforeRelative = { width: separatorPx, snapshot: false };
      function getRenderedSeparatorWidth() { return separatorPx; }
      function restoreSeparatorWidth(value) {
          const width = parseSeparatorWidth(value);
          if (width === null) throw new Error('Invalid separator width');
          separatorPx = width;
          separatorIsSnapshot = true;
      }
      let isSmoothRendering = DEFAULT_SMOOTH_RENDERING;
      let isSoftBloom = DEFAULT_SOFT_BLOOM, softBloomIntensity = DEFAULT_BLOOM_INTENSITY, softBloom;
      let isBrushModeOn = true; 
      let isContinuousBrushOn = false;
      let hasPerformedInitialAutofill = false; 
      let hasTriggeredFirstNudge = false;
      let hasUsedRandomize = false;
      let isAnimating = false;
      let resizeIncreasing = true; // Direction is presentation-only and resets on a fresh app load.
      // isBreathing is now defined globally at the top
      let isSimModeActive = false;
      let selectedColor = null;
      let isRainbowModeActive = false;
      let selectedColorIndex = -1;
      let colorPickerPage = 0;
      let longPressTimer = null;
      let wasLongPress = false;
      let startupSettings = loadProfileStartup(loadStartup());
      let simulationInitSettings = loadSimInit();
      let brushSize = 1;
      let paletteBrushFeedbackTimer = null;
      let colorBrushFeedbackTimer = null;
      let brushShape = 'circle';
      let isLifePlaying = false;
      let animationFrameId = null;
      let armedSimulation = null;
      let showContourBrushAnchor = false;
      let symmetryMode = 'off';
let brightnessEvoMode = 'off'; // ישמור את המצב הנבחר: 'off', 'brightness', או 'contrast'
let dlaMode = 'off'; // 'off', 'genetics', or 'no-genetics'
let spiralMode = 'off';
let magnetMode = 'off';
 let gsMode = 'off'; // 'off', 'up', 'right', 'down', 'left', 'center_x', 'radial', 'vortex'

// These are the playable entries; Off belongs to the paused cycle only.
const previewCycleModes = {
    gameOfLife: ['personal', 'shuffle', 'coral'],
    sandpile: ['personal', 'ripples', 'nova'],
    pulseSparks: PULSE_PRESET_CYCLE,
    brightnessEvo: ['brightness', 'contrast'],
    dla: ['genetics', 'no-genetics'],
    erosion: ['channels', 'channels-solid', 'legacy'],
    islands: ['classic', 'oil'],
    contour: ['all', 'dead'],
    tree: TREE_MODES,
    nudgeBrighter: ['nudgeBrighter', 'nudgeDarker'],
    magnet: MAGNET_CYCLE.filter(mode => mode !== 'off'),
    fibonacci: FIBONACCI_MODES
};
      const cycleMemory = createEvolutionModeMemory({blocked:()=>isMacroLoaded||isMacroPlaying||isExecutingMacroCommand});
      let selectingCycleMode = false, cycleMemoryAfterReplay = false;

      // breatheEvoMode is defined at the top
      
      const isGold = (index) => boardState[index]?.isGold;
      const paletteLen = () => palette().length;
      const norm = (k, m = paletteLen()) => ((k % m) + m) % m;

      let history = [];
      let future = [];

      const originalColorPickerIconHTML = dom.btnColorPicker.innerHTML;
      
      let evolutionDrawer, refreshExperimentalSimulationControls;
      const experimentalSimulations=createExperimentalSimulationFlags();
      let evolutionSlots = [...DEFAULT_EVOLUTION_LAYOUT], evolutionTessellationHomes = {};
      let modals;
      let settingsProfiles, luminanceAnchorPreference;

      function palette() {
          const active = C.PALETTES[activePaletteIndex];
          if (appliedPaletteSorts.get(active) !== currentSortMethod) {
              active.colors = sortCataloguePalette(active, currentSortMethod);
              appliedPaletteSorts.set(active, currentSortMethod);
          }
          return active.colors;
      }
      function getErosionRecordingRules() { return recordErosionRules(erosionRules, palette().length); }

// === פונקציה לדחיסת מצב הלוח עבור המאקרו ===
function compressBoardState() {
    if (boardState.length === 0) return "";
    let compressed = [];
    let currentK = boardState[0].k;
    let count = 1;

    for (let i = 1; i < boardState.length; i++) {
        if (boardState[i].k === currentK) {
            count++;
        } else {
            compressed.push(`${count}x${currentK}`);
            currentK = boardState[i].k;
            count = 1;
        }
    }
    compressed.push(`${count}x${currentK}`);
    return compressed.join(',');
}

      function getCurrentState({ forHistory = false } = {}) {
          const snapshot = {
            n, 
            activePaletteIndex, 
            paletteName: C.PALETTES[activePaletteIndex].originalName, 
            separatorPx,
currentSortMethod, 
            evolutionTuning: structuredClone(evolutionTuning),
            brightnessEvoMode, breatheEvoMode, dlaMode,
            ...(['brightnessEvo', 'breathe', 'islands', 'dla'].includes(armedSimulation) ? { tuningSimulation: armedSimulation } : {}),
            spiralMethod: armedSimulation === 'spiral' ? spiralMode : undefined,
            ...(armedSimulation === 'spiral' && POLYGON_CIRCULATION_MODES.includes(spiralMode)
                ? { polygonFlowPhase: normalizePolygonFlowPhase(spiralRules.polygonFlowPhase, spiralMode) } : {}),
            ...(armedSimulation === 'spiral' && spiralMode === 'pulse_sparks' ? {pulseFlowState:restorePulseState(spiralRules.pulseState?.n === n ? spiralRules.pulseState : createPulseState(n))} : {}),
            ...(isTornadoSelected() ? {tornadoVersion: vorticesSpiralRules.tornadoVersion, tornadoFrame: vorticesSpiralRules.tornadoFrame} : {}),
            ...(armedSimulation === 'gravitationalSort' ? { gravityRules: getGravityRecordingRules() } : {}),
            erosionMode: armedSimulation === 'erosion' ? erosionRules.mode : undefined,
            ...(armedSimulation === 'contour' ? { contourState: getContourSnapshot() } : {}),
            ...(armedSimulation === 'polyrhythm' ? {polyrhythmState:getPolyrhythmState()} : {}),
            ...(armedSimulation === 'cymatics' ? {cymaticsState:getCymaticsSnapshot()} : {}),
            ...(armedSimulation === 'ink' ? {inkState:getInkSnapshot()} : {}),
            ...(armedSimulation === 'oil' ? {oilState:getOilSnapshot()} : {}),
            ...(armedSimulation === 'pulseSparks' ? {pulseSnapshot:getPulseSnapshot()} : {}),
            ...(armedSimulation === 'network' ? {networkState:getNetworkSnapshot()} : {}),
            ...(armedSimulation === 'tree' ? {treeState:getTreeSnapshot()} : {}),
            ...(armedSimulation === 'fibonacci' ? {fibonacciState:getFibonacciSnapshot()} : {}),
            ...(armedSimulation === 'islands' && islandsSession ? { islandsState: restoreIslandsSession(islandsSession) } : {}),
            tiles: boardState.map(tile => ({ 
                k: tile.k, 
                isGold: tile.isGold,
                v: tile.v
            }))
          };
          if (forHistory && armedSimulation === 'turing') {
              const preview = snapshotTuringPreview(snapshot.tiles);
              const runtime = turingState?.version >= 2 && shouldKeepTuringRuntime() ? snapshotTuringRuntime(turingState) : null;
              if (preview || runtime) turingHistoryRuntime.set(snapshot, { preview, runtime });
          }
          return snapshot;
      }

      function logCurrentStateAsInit() {
        const stateSnapshot = {
            recipeVersion: 2,
            n: n,
            pal: activePaletteIndex,
            sort: currentSortMethod,
            sep: separatorPx,
            board: compressBoardState(),
            ...(isLifePlaying && armedSimulation ? { liveSimulation: {
                version: 1, simulation: armedSimulation, details: getSimulationRecordingDetails(),
                generation: currentGenerationCount,
                elapsed: armedSimulation === 'breathe' ? Math.max(0, performance.now() - breatheStartTime) : 0
            } } : {}),
            ...(boardState.some(tile => tile.isGold) ? { gold: boardState.flatMap((tile, i) => tile.isGold ? [i] : []) } : {})
        };
        window.logArtEvent('INIT_STATE', JSON.stringify(stateSnapshot));
    }


      function areStatesEqual(stateA, stateB, { ignoreDlaPreferences = false } = {}) {
        if (!stateA || !stateB) return false;
        const turingA = turingHistoryRuntime.get(stateA), turingB = turingHistoryRuntime.get(stateB);
        if (turingA?.runtime?.generation !== turingB?.runtime?.generation || turingA?.preview?.mix !== turingB?.preview?.mix) return false;
        if (stateA.tornadoVersion !== stateB.tornadoVersion || stateA.tornadoFrame !== stateB.tornadoFrame) return false;
        if (stateA.polygonFlowPhase !== stateB.polygonFlowPhase) return false;
        if (JSON.stringify(stateA.pulseFlowState) !== JSON.stringify(stateB.pulseFlowState)) return false;
        if (JSON.stringify(stateA.gravityRules) !== JSON.stringify(stateB.gravityRules)) return false;
        if(JSON.stringify(stateA.polyrhythmState)!==JSON.stringify(stateB.polyrhythmState))return false;
        if(JSON.stringify(stateA.cymaticsState)!==JSON.stringify(stateB.cymaticsState))return false;
        if(JSON.stringify(stateA.inkState)!==JSON.stringify(stateB.inkState))return false;
        if(JSON.stringify(stateA.oilState)!==JSON.stringify(stateB.oilState))return false;
        if(JSON.stringify(stateA.islandsState?.oilState)!==JSON.stringify(stateB.islandsState?.oilState) ||
           JSON.stringify(stateA.islandsState?.oilRules)!==JSON.stringify(stateB.islandsState?.oilRules))return false;
        if(JSON.stringify(stateA.treeState)!==JSON.stringify(stateB.treeState))return false;
        if(JSON.stringify(stateA.pulseSnapshot)!==JSON.stringify(stateB.pulseSnapshot))return false;
        if(JSON.stringify(stateA.networkState)!==JSON.stringify(stateB.networkState))return false;
        if (JSON.stringify(stateA.fibonacciState) !== JSON.stringify(stateB.fibonacciState)) return false;
        if (JSON.stringify(stateA.contourState?.material) !== JSON.stringify(stateB.contourState?.material)) return false;
        if (stateA.contourState?.rules?.lineColor !== stateB.contourState?.rules?.lineColor) return false;
        if (JSON.stringify(stateA.contourState?.cracksState?.rainbowTrail) !== JSON.stringify(stateB.contourState?.cracksState?.rainbowTrail)) return false;
        if (ignoreDlaPreferences) {
            const { dla: dlaA, ...tuningA } = stateA.evolutionTuning ?? {};
            const { dla: dlaB, ...tuningB } = stateB.evolutionTuning ?? {};
            if (JSON.stringify(tuningA) !== JSON.stringify(tuningB)) return false;
        } else if (JSON.stringify(stateA.evolutionTuning) !== JSON.stringify(stateB.evolutionTuning) || stateA.dlaMode !== stateB.dlaMode) return false;
        if (stateA.brightnessEvoMode !== stateB.brightnessEvoMode || stateA.breatheEvoMode !== stateB.breatheEvoMode) return false;
        if (stateA.n !== stateB.n || stateA.activePaletteIndex !== stateB.activePaletteIndex || stateA.separatorPx !== stateB.separatorPx || stateA.symmetryMode !== stateB.symmetryMode || stateA.selectedColor !== stateB.selectedColor || stateA.isRainbowModeActive !== stateB.isRainbowModeActive || stateA.tiles.length !== stateB.tiles.length) return false;
        for (let i = 0; i < stateA.tiles.length; i++) {
          if (stateA.tiles[i].k !== stateB.tiles[i].k || stateA.tiles[i].isGold !== stateB.tiles[i].isGold) return false;
        }
        return true;
      }

      function applyState(state, { preserveCracksPreferences = false, preserveBrightnessPreferences = false, preserveCymaticsPreferences = false, preserveFibonacciPreferences = false, preserveDlaPreferences = false, preservePulsePreferences = false, preserveNetworkPreferences = false, preserveTreePreferences = false, preservePolyrhythmSelection = false } = {}) {
        const keepPolyrhythm=preservePolyrhythmSelection && armedSimulation==='polyrhythm';
        const currentPolyrhythm=keepPolyrhythm ? currentPolyrhythmState() : null;
        const restoredPolyrhythm=state.polyrhythmState ? validatePolyrhythmBoardState(state.polyrhythmState,state.n) : null;
        const brightnessPreferences = preserveBrightnessPreferences ? { rules:{...evolutionTuning.brightnessEvo}, mode:brightnessEvoMode } : null;
        const dlaPreferences = preserveDlaPreferences ? {
            tuning: { ...evolutionTuning.dla },
            mode: armedSimulation === 'dla' && dlaMode !== 'off' ? dlaMode : (dlaRules.colorGenetics ? 'genetics' : 'no-genetics')
        } : null;
        if (state.gravityRules) validateGravitySnapshot(state.gravityRules);
        if (state.contourState) {
            validateContourSnapshot(state.contourState);
            if (state.contourState.cracksState && state.contourState.cracksState.n !== state.n) throw new Error('Cracks board size mismatch');
        }
        if(state.cymaticsState){const c=validateCymaticsSnapshot(state.cymaticsState);if(c.state.n!==state.n)throw new Error('Cymatics board size mismatch');}
        if(state.inkState){const ink=validateInkSnapshot(state.inkState);if(ink.state.n!==state.n)throw new Error('Ink board size mismatch');}
        if(state.pulseFlowState && restorePulseState(state.pulseFlowState).n !== state.n) throw Error('Pulse board size mismatch');
        if(state.oilState){const oil=validateOilSnapshot(state.oilState);if(oil.state.n!==state.n)throw new Error('Oil board size mismatch');}
        if(state.pulseSnapshot && validatePulseSnapshot(state.pulseSnapshot).state.n!==state.n)throw Error('Pulse board size mismatch');
        if(state.networkState){const network=validateNetworkSnapshot(state.networkState);if(network.state.n!==state.n)throw new Error('Network board size mismatch');}
        if(state.treeState){const tree=validateTreeSnapshot(state.treeState);if(tree.state.n!==state.n)throw Error('Tree board size mismatch');}
        if(!state.treeState && typeof treeState!=='undefined')treeState=null;
        const fibonacci = state.fibonacciState ? validateFibonacciState(state.fibonacciState) : null;
        if (fibonacci && fibonacci.n !== state.n) throw new Error('Fibonacci board size mismatch');
        if(!state.inkState)inkState=null;
        if(!state.oilState)oilState=null;
        if(!state.networkState)networkState=null;
        if(!state.pulseSnapshot)pulseState=null;
        clearPaletteColorTransition(dom.board);
        if (state.evolutionTuning) {
            validateEvolutionTuning(state.evolutionTuning);
            if (['brightnessEvo', 'breathe', 'islands', 'dla'].includes(state.tuningSimulation) && armedSimulation !== state.tuningSimulation) {
                armSimulation(state.tuningSimulation, { recordIslandsStart: false });
            }
            restoreEvolutionTuningState({ ...state,
                evolutionTuning: { ...state.evolutionTuning,
                    ...(brightnessPreferences ? { brightnessEvo: brightnessPreferences.rules } : {}),
                    ...(dlaPreferences ? { dla: dlaPreferences.tuning } : {}) },
                brightnessEvoMode: brightnessPreferences?.mode ?? state.brightnessEvoMode,
                dlaMode: dlaPreferences ? (armedSimulation === 'dla' ? dlaPreferences.mode : 'off') : state.dlaMode
            }, { preserveDlaPreferences });
        }
        let paletteIdx = C.PALETTES.findIndex(p => p.originalName === state.paletteName);
        if (paletteIdx === -1) {
            paletteIdx = state.activePaletteIndex;
        }

activePaletteIndex = paletteIdx >= 0 && paletteIdx < C.PALETTES.length ? paletteIdx : 0;
        restoreSeparatorWidth(state.separatorPx ?? 0);

        if (state.currentSortMethod && state.currentSortMethod !== currentSortMethod) {
            currentSortMethod = normalizeSortMethod(state.currentSortMethod);
            // עדכון האייקון של הכפתור
            const modeIndex = SORT_MODES.findIndex(m => m.method === currentSortMethod);
            if (modeIndex !== -1) {
                currentSortIndex = modeIndex;
                if (dom.sortIconGroup) dom.sortIconGroup.innerHTML = SORT_MODES[currentSortIndex].icon;
            }
            // רענון חלונית בחירת הצבעים
            if (modals && typeof modals.renderColorPickerContent === 'function') {
                modals.renderColorPickerContent();
            }
        }

        syncSelectedColorWithPalette();
        updatePaletteHeader();
        updateSymmetryUI();

        if (n !== state.n) {
            n = state.n;
            initializeBoardAndCanvas(false); 
        }

        boardState = state.tiles.map(tileState => ({
k: tileState.k,
            v: tileState.v !== undefined ? tileState.v : tileState.k,
            prevK: null,
            animStart: 0,
            isGold: tileState.isGold,
            startDelay: 0
        }));

        if (state.gravityRules) {
            restoreGravityRules(state.gravityRules);
        }

        // Older project files have no spiralMethod and keep their old behavior.
        if (state.spiralMethod && state.spiralMethod !== 'off' &&
            [...GEOMETRIC_FLOW_MODES, ...POLYGON_CIRCULATION_MODES, 'triangle', 'b', 'black_hole', 'vortex', 'turbine2', 'tornado', 'left', 'a'].includes(state.spiralMethod)) {
            if (armedSimulation !== 'spiral') armSimulation('spiral', { spiralEntry: state.spiralMethod });
            spiralMode = state.spiralMethod;
            const rules = getActiveSpiralRules();
            rules.method = state.spiralMethod;
            rules.tornadoVersion = [2, 3].includes(state.tornadoVersion) ? state.tornadoVersion : 1;
            rules.tornadoFrame = Number.isSafeInteger(state.tornadoFrame) && state.tornadoFrame >= 0 ? state.tornadoFrame : 0;
            restorePolygonFlowPhase(rules, state.polygonFlowPhase);
            if (state.spiralMethod === 'pulse_sparks' && state.pulseFlowState) rules.pulseState = restorePulseState(state.pulseFlowState);
            updateSpiralButtonUI();
        }
        
        if (['legacy', 'channels', 'channels-solid'].includes(state.erosionMode)) {
            if (armedSimulation !== 'erosion') armSimulation('erosion');
            erosionRules.mode = state.erosionMode;
        }
        updateErosionButtonUI();
        if (state.islandsState) {
            if (armedSimulation !== 'islands') armSimulation('islands', { recordIslandsStart: false });
            islandsSession = restoreIslandsSession(state.islandsState);
            updateIslandsButtonUI();
        }
        if (state.contourState) restoreContourSnapshot(state.contourState, { preservePreferences: preserveCracksPreferences && (contourMode === 'cracks' || state.contourState.mode === 'cracks') });
        if(state.cymaticsState)restoreCymaticsSnapshot(state.cymaticsState,{preservePreferences:preserveCymaticsPreferences});
        if(state.inkState)restoreInkSnapshot(state.inkState);
        if(state.oilState)restoreOilSnapshot(state.oilState);
        if (state.pulseSnapshot) restorePulseSnapshot(state.pulseSnapshot,{preservePreferences:preservePulsePreferences});
        if (state.networkState) restoreNetworkSnapshot(state.networkState, { preservePreferences: preserveNetworkPreferences });
        if(state.treeState)restoreTreeSnapshot(state.treeState,{preservePreferences:preserveTreePreferences});
        if (fibonacci) restoreFibonacciState(fibonacci);
        else if (armedSimulation === 'fibonacci') {
            resetFibonacciRuntime();
            updateFibonacciButtonUI();
        } else fibonacciState = null;
        if (preserveFibonacciPreferences && fibonacciState) applyFibonacciPreferences(fibonacciState);
        const turingSnapshot = turingHistoryRuntime.get(state);
        const runtime = turingSnapshot?.runtime;
        turingHistoryPreview = null;
        if (runtime && shouldKeepTuringRuntime()) {
            if (armedSimulation !== 'turing') armSimulation('turing');
            const intro = turingSnapshot.preview ? { ...turingSnapshot.preview, palette: palette() } : null;
            turingState = { ...runtime, intro, shared: true };
        } else {
            if (turingState?.version >= 2) turingState = null;
            if (turingSnapshot?.preview && armedSimulation === 'turing') {
                turingHistoryPreview = {
                    board: boardState, tiles: state.tiles,
                    intro: { ...turingSnapshot.preview, palette: palette() }
                };
            }
        }
        if (keepPolyrhythm || (restoredPolyrhythm && !preservePolyrhythmSelection)) {
            if (armedSimulation!=='polyrhythm') armSimulation('polyrhythm');
            polyrhythmState=currentPolyrhythm && (!restoredPolyrhythm ||
                restoredPolyrhythm.paletteMean!==currentPolyrhythm.paletteMean ||
                restoredPolyrhythm.paletteTone!==currentPolyrhythm.paletteTone ||
                restoredPolyrhythm.centerBlocks!==currentPolyrhythm.centerBlocks ||
                restoredPolyrhythm.perimeterWidth!==currentPolyrhythm.perimeterWidth ||
                restoredPolyrhythm.paletteAlternate!==currentPolyrhythm.paletteAlternate || !matchesPolyrhythmSettings(restoredPolyrhythm,
                polyrhythmStateRatio(currentPolyrhythm),currentPolyrhythm.coordinated===true,
                currentPolyrhythm.rotation??DEFAULT_POLYRHYTHM_ROTATION,currentPolyrhythm.blockRotationOnly===true))
                ? renewPolyrhythmState(currentPolyrhythm) : restoredPolyrhythm;
            if (!preservePolyrhythmSelection) installRecordedPolyrhythm(polyrhythmState);
        }
        applySeparator();
      }

      function pushHistory(state) {
        state.id = nextHistoryActionId++;
        window.logArtEvent('HISTORY_ACTION', JSON.stringify({
            recipeVersion: 2,
            id: state.id,
            from: historyRecipeCursor,
            to: artRecipeLog.length
        }), isExecutingMacroCommand);
        historyRecipeCursor = artRecipeLog.length;
        history.push(state);
        if (history.length > C.HISTORY_LIMIT) { history.shift(); }
        future = [];
        updateUndoRedoButtons();
      }

      function performAction(actionFn) {
        if (typeof macroEnding !== 'undefined' && macroEnding?.active()) stopMacro();
        const beforeState = getCurrentState({ forHistory: true });
        actionFn();
        const afterState = getCurrentState({ forHistory: true });
        if (!areStatesEqual(beforeState, afterState)) {
            pushHistory({ before: beforeState, after: afterState });
            hasPerformedInitialAutofill = true;
        }
      }

      function undo() {
        finishBrushGesture();
        windPainter?.stop();
        if (isLifePlaying) pauseLife();
        if (history.length === 0) return;
        const lastAction = history.pop();
        future.push(lastAction);
        applyArtworkHistoryState(lastAction.before);
        const settings = getHistorySettings(getCurrentState());
        const networkStart = lastAction.before.networkState;
        lastAction.networkRulesKeptOnUndo = Boolean(networkStart &&
            JSON.stringify(networkStart.rules) !== JSON.stringify(settings.networkState?.rules));
        lastAction.treeRulesKeptOnUndo = Boolean(lastAction.before.treeState && JSON.stringify(lastAction.before.treeState.rules)!==JSON.stringify(settings.treeState?.rules));
        window.logArtEvent('UNDO', JSON.stringify({ recipeVersion: 2, id: lastAction.id, settings }), isExecutingMacroCommand);
        historyRecipeCursor = artRecipeLog.length;
        updateUndoRedoButtons();
      }

      function redo() {
        finishBrushGesture();
        windPainter?.stop();
        if (isLifePlaying) pauseLife();
        if (future.length === 0) return;
        const nextAction = future.pop();
        const networkBeforeRedo = nextAction.networkRulesKeptOnUndo ? nextAction.before.networkState : undefined;
        history.push(nextAction);
        applyArtworkHistoryState(nextAction.after);
        window.logArtEvent('REDO', JSON.stringify({
            recipeVersion: 2, id: nextAction.id, settings: getHistorySettings(getCurrentState()), networkBeforeRedo, treeBeforeRedo: nextAction.treeRulesKeptOnUndo ? nextAction.before.treeState : undefined
        }), isExecutingMacroCommand);
        historyRecipeCursor = artRecipeLog.length;
        updateUndoRedoButtons();
      }

      function applyArtworkHistoryState(state) {
        const preservePreferences = !isExecutingMacroCommand && !isMacroPlaying;
        applyState(state, {
            preserveCracksPreferences: preservePreferences,
            preserveBrightnessPreferences: preservePreferences,
            preserveCymaticsPreferences: preservePreferences,
            preserveFibonacciPreferences: preservePreferences,
            preserveDlaPreferences: preservePreferences,
            preservePulsePreferences: preservePreferences,
            preserveNetworkPreferences: preservePreferences,
            preserveTreePreferences: preservePreferences,
            preservePolyrhythmSelection: preservePreferences
        });
      }

      function updateUndoRedoButtons() {
        dom.btnUndo.disabled = history.length === 0 && !(isLifePlaying && simulationStartState);
        dom.btnRedo.disabled = future.length === 0 || isLifePlaying;
      }

      function getPaletteColor(k) { return palette()[norm(k)]; }

      function initializeBoardAndCanvas(createEmptyState = true) {
          clearPaletteColorTransition(dom.board);
          canvas = dom.boardCanvas;
          if (!canvas) { return; }
          ctx = canvas.getContext('2d');
          
          if (createEmptyState) {
            if (typeof spiralRules !== 'undefined') delete spiralRules.pulseState;
boardState = new Array(n * n).fill(null).map(() => ({
                k: 0,
                v: 0,
                prevK: null,
                animStart: 0,
                isGold: false,
                startDelay: 0}));
            hasPerformedInitialAutofill = false;
          }
          fitCurrentSeparator();
          renderToScreen(null);
      }

      function animationLoop(timestamp) {
          let isStillAnimating = false;
          const now = performance.now();
          
          boardState.forEach(tile => {
              if (tile.prevK !== null) {
                  const elapsed = now - tile.animStart;
                  if (elapsed < ANIMATION_DURATION) {
                      isStillAnimating = true;
                  } else {
                      tile.prevK = null; 
                  }
              }
          });

          renderToScreen(now);

          if (isStillAnimating || (isLifePlaying && armedSimulation === 'breathe')) {
              animationLoopId = requestAnimationFrame(animationLoop);
          } else {
              animationLoopId = null; 
          }
      }

      function startAnimationLoop() {
          if (!animationLoopId) {
              animationLoopId = requestAnimationFrame(animationLoop);
          }
      }
      

// משתנים גלובליים לציור מהיר (מחוץ לפונקציה כדי למחזר אותם)
let offscreenRenderCanvas = null;
let offscreenRenderCtx = null;
let cachedImgData = null; // משתנה למניעת דליפת זיכרון!

function renderBoard(targetCtx, width, height, timestamp = performance.now(), smooth = false, renderSeparatorPx = getRenderedSeparatorWidth(), previousBeatColors = null, displayHistory = null) {
    if (isLifePlaying && armedSimulation === 'breathe' && randomBreatheSession) {
        randomBreatheSession.update(Math.max(0, (timestamp ?? performance.now()) - breatheStartTime));
    }
    if (!targetCtx) return;
    if (boardState.length === 0) return;

    const currentPalette = palette();
    const paletteAsRgb = currentPalette.map(hexToRgb);
    const getBeatMidpoint = (tile, index) => {
        const from = paletteAsRgb[norm(previousBeatColors[index])];
        const to = paletteAsRgb[norm(tile.k)];
        return to.map((channel, i) => Math.round((channel + from[i]) / 2));
    };
    // An opt-in history of raw frames detects rapid reversals without feeding back into the board.
    const displayColor = displayHistory && ((tile, i) => {
        const rgb = tile.isGold ? goldRgb : previousBeatColors && previousBeatColors[i] !== tile.k
            ? getBeatMidpoint(tile, i) : paletteAsRgb[norm(tile.k)];
        return polyrhythmDisplayColor(displayHistory, i, rgb, tile.isGold);
    });
    const goldRgb = [255, 215, 0];
    const turingView = armedSimulation === 'turing' ? getTuringHistoryPreview(currentPalette) : null;
    const turingIntro = turingView?.intro;
    const matchesTuringTile = (tile, index) =>
        tile.k === (turingView.tiles ? turingView.tiles[index].k : turingState.lastBoardK[index]);
    const getTuringIntroColor = (tile, index) => {
        const from = paletteAsRgb[norm(turingIntro.ranks[index])];
        const to = paletteAsRgb[norm(tile.k)];
        return from.map((channel, i) => Math.round(lerp(channel, to[i], turingIntro.mix)));
    };

    // ---------------------------------------------------------
    // נתיב אולטרה-מהיר: מצב סימולציה (בלי מרווחים - separatorPx === 0)
    // ---------------------------------------------------------
    if (renderSeparatorPx === 0) {
        if (!offscreenRenderCanvas) {
            offscreenRenderCanvas = document.createElement('canvas');
            offscreenRenderCtx = offscreenRenderCanvas.getContext('2d', { willReadFrequently: true });
        }
        
        // יצירת חלל הזיכרון *רק פעם אחת* (או כשהלוח משנה גודל) - סוגר את דליפת הזיכרון
        if (offscreenRenderCanvas.width !== n) {
            offscreenRenderCanvas.width = n;
            offscreenRenderCanvas.height = n;
            cachedImgData = offscreenRenderCtx.createImageData(n, n);
        } else if (!cachedImgData) {
            cachedImgData = offscreenRenderCtx.createImageData(n, n);
        }

        const imgData = cachedImgData;
        const data = imgData.data;

        for (let i = 0; i < n * n; i++) {
            const tileData = boardState[i];
            if (!tileData) continue;

            let rgb;
            if (displayColor) {
                rgb = displayColor(tileData, i);
            } else if (isLifePlaying && armedSimulation === 'breathe' && !tileData.isGold) {
                const brightnessFactor = randomBreatheSession
                    ? randomBreatheSession.factor(i)
                    : Simulations.getBreatheBrightnessFactor(tileData, timestamp, breatheStartTime, breatheEvoMode, evolutionTuning.breathe);
                const baseRgb = paletteAsRgb[norm(tileData.k)];
                rgb = [
                    Math.round(baseRgb[0] * brightnessFactor),
                    Math.round(baseRgb[1] * brightnessFactor),
                    Math.round(baseRgb[2] * brightnessFactor)
                ];
            }
            
         else if (tileData.isGold) {
                rgb = goldRgb;
            } else if (previousBeatColors && previousBeatColors[i] !== tileData.k) {
                rgb = getBeatMidpoint(tileData, i);
            } else if (turingIntro && matchesTuringTile(tileData, i)) {
                rgb = getTuringIntroColor(tileData, i);
            } else if (tileData.prevK !== null && timestamp) {
                const elapsed = timestamp - tileData.animStart;
                const progress = Math.min(elapsed / ANIMATION_DURATION, 1.0);
                const fromRgb = paletteAsRgb[norm(tileData.prevK)];
                const toRgb = paletteAsRgb[norm(tileData.k)];
                rgb = [
                    Math.round(lerp(fromRgb[0], toRgb[0], progress)),
                    Math.round(lerp(fromRgb[1], toRgb[1], progress)),
                    Math.round(lerp(fromRgb[2], toRgb[2], progress))
                ];
            } else {
                rgb = paletteAsRgb[norm(tileData.k)];
            }

            // כתיבה ישירה לזיכרון התמונה (4 תאים לכל פיקסל: R, G, B, Alpha)
            const dataIndex = i * 4;
            data[dataIndex] = rgb[0];     // Red
            data[dataIndex + 1] = rgb[1]; // Green
            data[dataIndex + 2] = rgb[2]; // Blue
            data[dataIndex + 3] = 255;    // Alpha (אטימות מלאה)
        }

        // צייר את המערך לקנבס הווירטואלי הקטן
        offscreenRenderCtx.putImageData(imgData, 0, 0);

        // מתיחת הקנבס הווירטואלי על פני הקנבס האמיתי
        targetCtx.imageSmoothingEnabled = smooth;
        if (smooth) targetCtx.imageSmoothingQuality = 'high';
        targetCtx.drawImage(offscreenRenderCanvas, 0, 0, width, height);
        
        return; // סיימנו את הרינדור המהיר!
    }

    // ---------------------------------------------------------
    // נתיב רגיל וקלאסי (כשיש מרווחים, separatorPx > 0)
    // ---------------------------------------------------------
    targetCtx.fillStyle = '#000000';
    targetCtx.fillRect(0, 0, width, height);

    const totalGapSize = (n - 1) * renderSeparatorPx;
    const tileSize = (width - totalGapSize) / n;

    for (let i = 0; i < n * n; i++) {
        const tileData = boardState[i];
        if (!tileData) continue;

        let finalColor;

        if (displayColor) {
            finalColor = `rgb(${displayColor(tileData, i).join(',')})`;
        } else if (isLifePlaying && armedSimulation === 'breathe' && !tileData.isGold) {
            const brightnessFactor = randomBreatheSession
                    ? randomBreatheSession.factor(i)
                    : Simulations.getBreatheBrightnessFactor(tileData, timestamp, breatheStartTime, breatheEvoMode, evolutionTuning.breathe);
            const originalColor = getPaletteColor(tileData.k);
            finalColor = adjustBrightness(originalColor, brightnessFactor);
        }
        else if (tileData.isGold) {
            finalColor = C.GOLD || '#FFD700';
        } else if (previousBeatColors && previousBeatColors[i] !== tileData.k) {
            finalColor = `rgb(${getBeatMidpoint(tileData, i).join(',')})`;
        } else if (turingIntro && matchesTuringTile(tileData, i)) {
            finalColor = `rgb(${getTuringIntroColor(tileData, i).join(',')})`;
        } else if (tileData.prevK !== null && timestamp) {
            const elapsed = timestamp - tileData.animStart;
            const progress = Math.min(elapsed / ANIMATION_DURATION, 1.0);
            
            const fromRgb = paletteAsRgb[norm(tileData.prevK)];
            const toRgb = paletteAsRgb[norm(tileData.k)];

            const r = Math.round(lerp(fromRgb[0], toRgb[0], progress));
            const g = Math.round(lerp(fromRgb[1], toRgb[1], progress));
            const b = Math.round(lerp(fromRgb[2], toRgb[2], progress));
            
            finalColor = `rgb(${r},${g},${b})`;
        } else {
            finalColor = getPaletteColor(tileData.k);
        }

        targetCtx.fillStyle = finalColor;
        const row = Math.floor(i / n);
        const col = i % n;
        const x = col * (tileSize + renderSeparatorPx);
        const y = row * (tileSize + renderSeparatorPx);
        
        targetCtx.fillRect(x, y, tileSize, tileSize);
    }
}



      function renderPulseSignals(target, width, height) {
        if(!pulseRules.showPulses)return;
        const state=armedSimulation==='pulseSparks'?pulseState:armedSimulation==='spiral'&&spiralMode==='pulse_sparks'?spiralRules.pulseState:null;
        if(state?.n!==n)return;
        const gap=getRenderedSeparatorWidth();
        const size = Math.max(0,(Math.min(width,height)-(n-1)*gap)/n), pitch = size+gap;
        target.save(); target.fillStyle='rgba(255,244,190,.7)';
        const dot=Math.max(.6,size*.2);
        for (const [index] of state.front) {
            if (boardState[index]?.isGold) continue;
            target.fillRect(index%n*pitch+(size-dot)/2,Math.floor(index/n)*pitch+(size-dot)/2,dot,dot);
        }
        target.restore();
      }

      function updateTreeGrowthDebug(){if(!treeGrowthDebug)return;const active=armedSimulation==='tree'&&experimentalSimulations.visible('tree')&&experimentalSimulations.visible('treeGrowthDebug');treeGrowthDebug.update(active?{enabled:true,active:true,state:treeState,rules:getTreeRules(),playing:isLifePlaying}:{enabled:false,active:false});}
      const polyrhythmLuminance = (r,g,b) => .2126*r + .7152*g + .0722*b;
      function polyrhythmDisplayColor(history, index, rgb, protectedTile) {
        const offset = index * 3;
        const previous = history.rgb;
        const delta = polyrhythmLuminance(rgb[0],rgb[1],rgb[2]) -
            polyrhythmLuminance(previous[offset],previous[offset+1],previous[offset+2]);
        const priorDelta = history.delta[index];
        const reverse = !protectedTile && history.frames >= 2 && delta * priorDelta < 0 &&
            Math.abs(delta) >= 8 && Math.abs(priorDelta) >= 8;
        const displayed = reverse ? rgb.map((channel,i) => Math.round(lerp(channel,previous[offset+i],.4))) : rgb;
        previous[offset] = rgb[0];
        previous[offset+1] = rgb[1];
        previous[offset+2] = rgb[2];
        history.delta[index] = protectedTile ? 0 : delta;
        return displayed;
      }

      const POLYRHYTHM_TRANSITION_MS = 1000 / 30;

      function makePolyrhythmFrame() {
        const surface = document.createElement('canvas');
        return {surface, context:surface.getContext('2d',{alpha:false})};
      }

      function getPolyrhythmDisplayHistory() {
        if (polyrhythmDisplayHistory?.delta.length !== boardState.length) {
            polyrhythmDisplayHistory = {rgb:new Uint8Array(boardState.length*3),delta:new Float32Array(boardState.length),frames:0};
        }
        return polyrhythmDisplayHistory;
      }

      function capturePolyrhythmFrame(frame, {width,height,ratio}) {
        prepareDisplayCanvas(frame.surface, frame.context, width, height, ratio);
        renderBoard(frame.context, width, height, null, isSmoothRendering && isSmoothDisplayAvailable(n, separatorPx));
      }

      function preparePolyrhythmTransition(transition, duration) {
        const width=canvas.clientWidth, height=canvas.clientHeight, ratio=window.devicePixelRatio;
        if (!width || !height) return false;
        transition.start=transition.tickAt;
        transition.duration=duration;
        if (transition.ready && transition.width===width && transition.height===height && transition.ratio===ratio) {
            [transition.from,transition.to]=[transition.to,transition.from];
        } else if (!transition.hasFrom || transition.width!==width || transition.height!==height || transition.ratio!==ratio) {
            Object.assign(transition,{width,height,ratio});
            capturePolyrhythmFrame(transition.from,transition);
        }
        transition.ready=false;
        transition.hasFrom=true;
        return true;
      }

      function drawPolyrhythmTransition(transition, now) {
        const {width,height,ratio,from,to,start,duration}=transition;
        if (width!==canvas.clientWidth || height!==canvas.clientHeight || ratio!==window.devicePixelRatio) {
            renderToScreen(null);
            return;
        }
        if (!prepareDisplayCanvas(canvas,ctx,width,height,ratio)) return;
        const progress=transition.ready ? Math.min(1,Math.max(0,(now-start)/duration)) : 0;
        ctx.save();
        // Draw the opaque base first so the transition never exposes a cleared board.
        ctx.globalAlpha=1;
        ctx.drawImage(from.surface,0,0,width,height);
        ctx.globalAlpha=progress*progress*(3-2*progress);
        if (progress>0) ctx.drawImage(to.surface,0,0,width,height);
        ctx.restore();
        softBloom?.draw();
      }

      function renderToScreen(timestamp, previousBeatColors = null, polyrhythmBeat = false, paletteFrame = false) {
        // Paint, resize and sort display their authoritative board immediately.
        // The next transition should begin from that board instead of an old image.
        if (polyrhythmTransition) {
            polyrhythmTransition.ready=false;
            polyrhythmTransition.hasFrom=false;
        }
        polyrhythmPaletteFrameVisible=false;
        updateTreeGrowthDebug();
        if (!ctx || !canvas) return;
        const width = canvas.clientWidth, height = canvas.clientHeight;
        if (!prepareDisplayCanvas(canvas, ctx, width, height, window.devicePixelRatio)) return;
        const history = polyrhythmBeat && polyrhythmSlots[polyrhythmIndex].reduceFlicker
            ? getPolyrhythmDisplayHistory() : null;
        if (!history) polyrhythmDisplayHistory=null;
        renderBoard(ctx, width, height, timestamp, !paletteFrame && isSmoothRendering && isSmoothDisplayAvailable(n, separatorPx), undefined, previousBeatColors, history);
        polyrhythmPaletteFrameVisible=paletteFrame;
        canvas.classList.toggle('polyrhythm-palette-frame',paletteFrame);
        if (history?.frames < 2) history.frames++;
        renderPulseSignals(ctx, width, height);
        if (!paletteFrame) softBloom?.draw();
      }

      // --- startBreatheAnimation and stopBreatheAnimation are now removed. ---
      // Logic is merged into togglePlayPauseLife.
      
      function updatePaletteHeader() {
        clearTimeout(paletteBrushFeedbackTimer);
        paletteBrushFeedbackTimer = null;
        dom.btnPalette.classList.remove('palette-brush-size-feedback');
        const pal = C.PALETTES[activePaletteIndex];
        if (pal.iconHTML) { dom.btnPalette.innerHTML = pal.iconHTML; } 
        else { dom.btnPalette.innerHTML = ''; dom.btnPalette.textContent = pal.emoji; }
        const label = `${getText('tooltip_palette')}: ${getPaletteDisplayName(pal)} (${activePaletteIndex + 1}/${C.PALETTES.length})`;
        dom.btnPalette.title = getText('tooltip_palette');
        dom.btnPalette.setAttribute('aria-label', label);
      }

      function cyclePaletteBrushSize(direction, button = dom.btnPalette) {
        const index = BRUSH_SIZES.indexOf(brushSize);
        brushSize = BRUSH_SIZES[(Math.max(0, index) + direction + BRUSH_SIZES.length) % BRUSH_SIZES.length];
        settingsProfiles?.scheduleCapture();
        const restore = button === dom.btnPalette ? updatePaletteHeader : updateColorPickerButtonUI;
        restore();
        button.textContent = brushSizeLabel(brushSize);
        button.title = `${getText('init_brush_size')}: ${brushSize}`;
        button.setAttribute('aria-label', button.title);
        button.classList.add('palette-brush-size-feedback');
        if (button === dom.btnPalette) paletteBrushFeedbackTimer = setTimeout(restore, 900);
        else colorBrushFeedbackTimer = setTimeout(restore, 900);
      }
      
      function updateSeparatorButtonUI() {
          const level = selectedRelativeSeparator;
          const relativeName = { 5: 'separator_thick', 3: 'separator_medium', 1: 'separator_thin', 0: 'separator_none' }[level];
          const label = isRelativeSeparatorMode
              ? `${getText('tooltip_gap')}: ${getText(relativeName)} (${Number(getRenderedSeparatorWidth().toFixed(2))} px)`
              : `${getText('tooltip_gap')}: ${separatorPx}`;
          dom.btnGap.title = label;
          dom.btnGap.setAttribute('aria-label', label);
          const isOff = isRelativeSeparatorMode ? level === 0 : separatorPx === 0;
          dom.btnGap.querySelector('svg').setAttribute('stroke', isOff ? '#424242' : '#fff');
          dom.gapValue.style.color = isOff ? '#424242' : '';
          dom.gapValue.hidden = isRelativeSeparatorMode && level === 0;
          dom.gapValue.textContent = isRelativeSeparatorMode
              ? ({ 5: 'L', 3: 'M', 1: 'S', 0: '' }[level])
              : String(Number(separatorPx.toFixed(2)));
          dom.gapValue.classList.toggle('fractional-gap', !isRelativeSeparatorMode && !Number.isInteger(separatorPx));
          if (isRelativeSeparatorMode) dom.btnGap.dataset.relativeGap = ({ 5: 'thick', 3: 'medium', 1: 'thin', 0: 'none' }[level]);
          else delete dom.btnGap.dataset.relativeGap;
      }

      let separatorAvailabilityCache = { key: '', cycle: [], widths: [] };
      function separatorAvailability() {
          const width = dom.boardCanvas.clientWidth;
          const key = `${n}:${width}:${separatorCycle.join(',')}`;
          if (separatorAvailabilityCache.key !== key) {
              separatorAvailabilityCache = {
                  key,
                  cycle: availableSeparatorCycle(n, width, separatorCycle),
                  widths: availableSeparatorCycle(n, width, [6, 5, 4, 3, 2, 1, 0])
              };
          }
          return separatorAvailabilityCache;
      }
      function fitCurrentSeparator() {
          // Never run from the animation loop or modify the saved preferred cycle.
          const width = dom.boardCanvas.clientWidth;
          if (separatorIsSnapshot) {
              // Replay/load/history use the recorded number, independent of the current toggle.
              // Retain the existing safety fallback only for impossible old geometries.
              if (n > 1 && separatorPx * (n - 1) >= width) separatorPx = fitStartupSeparator(n, separatorPx, width);
              if (isRelativeSeparatorMode) selectedRelativeSeparator = RELATIVE_SEPARATOR_LEVELS.reduce((best, level) =>
                  Math.abs(relativeSeparatorWidth(n, width, level) - separatorPx) < Math.abs(relativeSeparatorWidth(n, width, best) - separatorPx) ? level : best, 0);
          } else if (isRelativeSeparatorMode) {
              separatorPx = relativeSeparatorWidth(n, width, selectedRelativeSeparator);
          } else if (separatorPx > 0) separatorPx = fitStartupSeparator(n, separatorPx, width, separatorAvailability().cycle);
          updateSeparatorButtonUI();
      }
      function applySeparator() {
          fitCurrentSeparator();
          renderToScreen(null); 
      }

      async function animateBoardTransition(actionFn) {
        if (isAnimating) return;
        isAnimating = true;
        dom.boardOverlay.style.opacity = '1';
        await new Promise(resolve => setTimeout(resolve, 350));
        actionFn();
        await new Promise(resolve => setTimeout(resolve, 50));
        dom.boardOverlay.style.opacity = '0';
        await new Promise(resolve => setTimeout(resolve, 350));
        isAnimating = false;
      }
      
      function applyInitialPattern() {
        const BLACK_INDEX = 0; 
        const centerIndex = Math.floor((n * n) / 2);
        boardState.forEach((tile, index) => {
          tile.isGold = (index === centerIndex);
          tile.k = tile.isGold ? 0 : BLACK_INDEX;
          tile.v = tile.k;
          tile.prevK = null;
        });
        renderToScreen(null);
      }

      function cycleSeparator() {
          performAction(() => {
            separatorIsSnapshot = false;
            if (isRelativeSeparatorMode) selectedRelativeSeparator = nextSeparatorWidth(selectedRelativeSeparator, RELATIVE_SEPARATOR_LEVELS);
            else separatorPx = nextSeparatorWidth(separatorPx, separatorAvailability().cycle);
            fitCurrentSeparator();
            window.logArtEvent('SEPARATOR_CHANGE', separatorPx);
            renderToScreen(null);
          });
      }

      function fillRandom({ animate = true } = {}) {
        const now = performance.now();
        const colorCount = paletteLen();
        boardState.forEach(tile => {
            tile.prevK = animate ? tile.k : null;
            tile.animStart = now;
            tile.isGold = false;
            tile.k = Math.floor(Math.random() * colorCount);
            tile.v = tile.k;
        });
        if (animate) startAnimationLoop();
        else renderToScreen(null);
      }

      function randomizeAll() {
        window.logArtEvent('--', 'Palette Randomized'); // תיעוד רנדומיזציה
        performAction(fillRandom);
        hasUsedRandomize = true;
      }

      function shuffleExistingColors() {
          const nonGoldIndices = [];
          const existingColors = [];
          boardState.forEach((tile, index) => {
              if (!tile.isGold) {
                  nonGoldIndices.push(index);
                  existingColors.push(tile.k);
              }
          });
          if (nonGoldIndices.length < 2) return;
          for (let i = existingColors.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [existingColors[i], existingColors[j]] = [existingColors[j], existingColors[i]];
          }
          const now = performance.now();
          const diff = [];
          nonGoldIndices.forEach((boardIndex, arrayIndex) => {
              const oldK = boardState[boardIndex].k;
              const newK = existingColors[arrayIndex];
              if (oldK !== newK) {
                  boardState[boardIndex].prevK = oldK;
                  boardState[boardIndex].animStart = now;
                  boardState[boardIndex].k = newK;
                  boardState[boardIndex].v = newK;
                  diff.push({ i: boardIndex, k: newK });
              }
          });
          window.logArtEvent('SHUFFLE_COLORS', JSON.stringify(diff));
          startAnimationLoop();
      }

      function goDark({ keepFibonacciMode = true, pulseEmissionSeed } = {}) {
        const darkestIndex = 0;
        const now = performance.now();
        boardState.forEach(tile => {
          if (tile.k !== darkestIndex || tile.isGold) {
              tile.prevK = tile.k;
              tile.animStart = now;
              tile.isGold = false;
              tile.k = darkestIndex;
              tile.v = darkestIndex;
          }
        });

        dlaState = null;
        turingState = null; turingHistoryPreview = null; inkState = null; oilState = null; networkState = null; pulseState = null; treeState = null;
        if (polyrhythmState) { polyrhythmState.phase=0; delete polyrhythmState.paletteTurn; }
        if (pulseEmissionSeed !== undefined) pulseState = createPulseState(n, pulseEmissionSeed);
        if (typeof spiralRules !== 'undefined') delete spiralRules.pulseState;
        if (armedSimulation === 'fibonacci') {
            if (keepFibonacciMode) resetFibonacciRuntime();
            else resetFibonacciRuntime(null, 'restart');
            updateFibonacciButtonUI();
        }
        startAnimationLoop();

      }

      function goDarkAction() {
        animateBoardTransition(() => {
            const pulseEmissionSeed = armedSimulation === 'pulseSparks' && pulseUsesSeed(getPulseRules())
                ? newPulseEmissionSeed() : undefined;
            const details = pulseEmissionSeed !== undefined ? `pulse-seed:${pulseEmissionSeed}`
                : armedSimulation === 'fibonacci' ? 'keep-cycle-mode' : '---';
            window.logArtEvent('GO_DARK', details);
            performAction(() => goDark({ pulseEmissionSeed }));
        });
      }
      
function invertGrid() {
        window.logArtEvent('Invert Colors', `Sort: ${currentSortMethod}`); // תיעוד היפוך צבעים כולל שיטת המיון

        performAction(() => {
            
            const len = paletteLen();
            const now = performance.now();
            boardState.forEach(tile => {
                if(!tile.isGold) {
                    const invertedIndex = (len - 1) - tile.k;
                    if (tile.k !== invertedIndex) {
                        tile.prevK = tile.k;
                        tile.animStart = now;
                        tile.k = invertedIndex;
                        tile.v = invertedIndex;
                    }
                }
            });
            startAnimationLoop();
        });
      }

      // Phase 1 Addition: New function to adapt colors
      function applyColorAdaptation() {
          if (needsColorAdaptation()) {
              window.logArtEvent('ADAPT_COLORS', '---');
          }
          boardState.forEach(tile => {
              if (!tile.isGold) {
                  const newK = norm(tile.k);
                  if (tile.k !== newK) {
                      tile.k = newK;
                      tile.v = newK;
                  }
              }
          });
      }

      function needsColorAdaptation() {
          return boardState.some(tile => !tile.isGold && tile.k !== norm(tile.k));
      }

      function adaptColors() {
          performAction(() => {
              applyColorAdaptation();
              renderToScreen(null);
          });
      }
      


function applyNudgeLogic(direction) {
          const now = performance.now();
          let changed = false;
          boardState.forEach(tile => {
            if (!tile.isGold) {
                let newIndex = norm(tile.k + direction);
                
                if (tile.k !== newIndex) {
                    tile.prevK = tile.k;
                    tile.animStart = now;
                    tile.k = newIndex;
                    tile.v = newIndex;
                    changed = true;
                }
            }
          });
          if (changed) startAnimationLoop();
      }

      function nudgeColors(direction) {
          performAction(() => applyNudgeLogic(direction));
      }

      function isNudgeSimulation(simulation = armedSimulation) {
          return simulation === 'nudgeBrighter' || simulation === 'nudgeDarker';
      }

      function updateNudgeButtonUI() {
          const active = isNudgeSimulation();
          const darker = armedSimulation === 'nudgeDarker'||(!active&&typeof cycleMemory!=='undefined'&&cycleMemory.entry('nudgeBrighter')==='nudgeDarker');
          const button = dom.btnNudgeBrighter;
          button.classList.toggle('simulation-active', active);
          button.setAttribute('aria-pressed', String(active));
          button.dataset.nudgeMode = darker ? 'darker' : 'brighter';
          // Keep one rendered SVG/filter layer across the complete cycle.
          // Swapping filtered SVGs with display:none can leave hover-glow trails.
          button.querySelector('svg path').setAttribute('d', darker
              ? 'M9 4 V 20 C 20 20, 20 4, 9 4 Z'
              : 'M8 5 C 8 12, 8 20, 17 20');
          const label = getText(darker ? 'help_nudge_backward' : 'help_nudge_forward').split('\n')[0];
          button.title = label;
          button.setAttribute('aria-label', label);
      }

      function selectNudgeMode(mode) {
          if (!['off', 'nudgeBrighter', 'nudgeDarker'].includes(mode)) throw Error('Invalid Nudge mode');
          if (mode === 'off') {
              if (isNudgeSimulation()) armSimulation(null);
          } else if (isNudgeSimulation()) {
              // A live direction change retains its generation clock and Undo segment.
              armedSimulation = mode;
          } else armSimulation(mode);
          updateNudgeButtonUI();
      }

      function cycleNudgeMode() {
          const next = nextEvolutionMode(isNudgeSimulation() ? armedSimulation : 'off', ['off', 'nudgeBrighter', 'nudgeDarker']);
          selectNudgeMode(next);
          window.logArtEvent('Nudge Mode Changed', next);
      }


      // Keep the chosen color stable when its palette index changes.
      function syncSelectedColorWithPalette() {
          selectedColorIndex = selectedColor ? palette().indexOf(selectedColor) : -1;
          if (selectedColorIndex === -1) selectedColor = null;
          updateGlowEffect();
          updateColorPickerButtonUI();
      }

      function resetSelectedColor() {
          selectedColor = null;
          selectedColorIndex = -1;
          isRainbowModeActive = false;
          updateGlowEffect();
          updateColorPickerButtonUI();
      }

      function resetToGoldAndDefaultPalette() {
        performAction(() => {
            activePaletteIndex = 0;
            separatorPx = 2;
            separatorIsSnapshot = false; selectedRelativeSeparator = relativeSeparatorLevel(separatorPx);
            n = 5;
            symmetryMode = 'off';
            resetSelectedColor();
            updatePaletteHeader();
            initializeBoardAndCanvas(true); 
            applyInitialPattern();
            applySeparator(); 
            updateSymmetryUI();
            hasPerformedInitialAutofill = true;
        });
        setBrushMode(true);
      }

      function visitSomewhereAction() {
        return animateBoardTransition(() => performAction(specialReset));
      }

      function specialReset() {
        activePaletteIndex = Math.floor(Math.random() * C.PALETTES.length);
        separatorPx = C.SEPARATORS[Math.floor(Math.random() * C.SEPARATORS.length)];
        n = C.SIZES[Math.floor(Math.random() * C.SIZES.length)];
        separatorIsSnapshot = false; selectedRelativeSeparator = relativeSeparatorLevel(separatorPx);
        resetSelectedColor();
        updatePaletteHeader();
        initializeBoardAndCanvas(true);
        fillRandom(); 
        applySeparator();
        hasPerformedInitialAutofill = true;
        logCurrentStateAsInit();
      }
      
function handlePaletteSwitch(backwards = false) {
        let nextIndex;
        if (backwards) {
            nextIndex = getPrevPaletteIndex(activePaletteIndex);
        } else {
            nextIndex = getNextPaletteIndex(activePaletteIndex);
        }
        switchToPalette(nextIndex);
      }

      

      // UI gestures opt in; recorded Palette Change / ADAPT_COLORS commands
      // remain explicit so older macros retain their original board semantics.
      function switchToPalette(index, { adapt = false } = {}) {
        // --- תוספת: תפיסת הבחירה אם אנחנו במצב החלפת פלטה למאקרו ---
        // נוודא שזה קורה רק כאשר המאקרו *לא* מנגן
        if (isSelectingMacroPalette && !isMacroPlaying) {
            pendingMacroPalette = index;
            isSelectingMacroPalette = false;

        // --- תוספת: עדכון כפתור המאקרו שיציג את הפלטה החדשה שנבחרה ---
        if (typeof updateMacroPaletteButtonUI === 'function') {
            updateMacroPaletteButtonUI(index);
        }
        // -------------------------------------------------------------

        if (modals && typeof modals.closeModal === 'function') modals.closeModal();
            return;
        }
        // -------------------------------------------------------------
        if (index === activePaletteIndex) return;
        clearPaletteColorTransition(dom.board);
        const previousCount = paletteLen();
        window.logArtEvent('Palette Change', `${C.PALETTES[index].name} | Sort: ${currentSortMethod}`); // תיעוד החלפת פלטה כולל שיטת מיון

        performAction(() => {
            activePaletteIndex = index;
            if (adapt && previousCount !== paletteLen()) applyColorAdaptation();
            resetSelectedColor();
            updatePaletteHeader();
            renderToScreen(null);
            if (isLifePlaying && !isExecutingMacroCommand && !isMacroPlaying &&
                (armedSimulation === 'nudgeBrighter' || armedSimulation === 'nudgeDarker') && nudgeAuto) {
                recordNudgeIntervalChange(automaticNudgeInterval(previousCount));
            }
            // Keep the resolved erosion snapshot inside this undoable palette action.
            if (!isExecutingMacroCommand && armedSimulation === 'erosion') {
                window.logArtEvent('Erosion Mode Changed', JSON.stringify(getErosionRecordingRules()));
            }
        });
        // Record the newly resolved pull range when a live Chi palette changes.
        // Playback receives ordinary absolute rule snapshots, never percentages.
        const activeChiRules = getActiveChiFlowRules();
        if (!isExecutingMacroCommand && armedSimulation === 'sandpile' &&
            (activeChiRules.reach === 0 || Number.isInteger(activeChiRules.reachOffset) || Number.isInteger(activeChiRules.reachPercent))) {
            window.logArtEvent('Chi Flow Mode Changed', JSON.stringify({ ...getChiFlowRecordingRules(), mode: chiFlowMode }));
        }
      }

      function switchPalette(backwards = false) {
        const shouldTriggerNudge = !hasUsedRandomize && !hasTriggeredFirstNudge;
        const previousIndex = activePaletteIndex;
        const previousFrame = !isSelectingMacroPalette && !isExecutingMacroCommand ? capturePaletteColors(dom.board) : null;
        handlePaletteSwitch(backwards);
        if (activePaletteIndex !== previousIndex) showPaletteColorTransition(dom.board, previousFrame);
        if (shouldTriggerNudge) {
            hasTriggeredFirstNudge = true;
            dom.btnRandom.classList.add('glow-animation');
            setTimeout(() => { dom.btnRandom.classList.remove('glow-animation'); }, 4000);
        }
      }

      function switchPaletteGroup() {
        if (isAnimating) return;
        const nextIndex = getNextPaletteGroupIndex(activePaletteIndex);
        if (nextIndex === activePaletteIndex) return;
        const fromCount = paletteLen();
        const previousFrame = capturePaletteGroupBoard(dom.board);
        // One gesture owns both the palette and the corrected board snapshot.
        switchToPalette(nextIndex, { adapt: true });
        if (activePaletteIndex === nextIndex) {
            showPaletteGroupTransition(dom.board, fromCount, paletteLen(), previousFrame);
        }
      }
      
      function _performResize(newSize) {
        const oldTiles = [...boardState];
        const oldSize = n;
        const oldSeparator = separatorPx;
        if (!isMacroLoaded && !isMacroPlaying && !isExecutingMacroCommand) separatorIsSnapshot = false;
        n = newSize;
        initializeBoardAndCanvas(true);
        const diff = oldSize - newSize;
        const offset = Math.floor(Math.abs(diff) / 2);

        if (newSize < oldSize) {
            for (let r = 0; r < newSize; r++) {
                for (let c = 0; c < newSize; c++) {
                    const newIndex = r * newSize + c;
                    const oldRow = r + offset;
                    const oldCol = c + offset;
                    const oldIndex = oldRow * oldSize + oldCol;
                    if (oldTiles[oldIndex]) { boardState[newIndex] = oldTiles[oldIndex]; }
                }
            }
        } else {
            for (let r = 0; r < newSize; r++) {
                for (let c = 0; c < newSize; c++) {
                    const newIndex = r * newSize + c;
                    const oldRow = r - offset;
                    const oldCol = c - offset;
                    if (oldRow >= 0 && oldRow < oldSize && oldCol >= 0 && oldCol < oldSize) {
                         const oldIndex = oldRow * oldSize + oldCol;
                         if (oldTiles[oldIndex]) { boardState[newIndex] = oldTiles[oldIndex]; }
                    }
                }
            }
        }
        renderToScreen(null);
        if (separatorPx !== oldSeparator) window.logArtEvent('SEPARATOR_CHANGE', separatorPx);
      }

      function resizeBoard(newSize) {
        if (newSize === n || isAnimating) return;
        return animateBoardTransition(() => {
            finishBrushGesture();
            windPainter?.stop();
            // Close the old-size run before recording the resize. Restart with
            // a new history segment so Undo cannot span two board dimensions.
            const resume = isLifePlaying;
            if (resume) pauseLife();
            performAction(() => {
                window.logArtEvent('GRID_RESIZE', newSize);
                _performResize(newSize);
                cracksState = null;
                cymaticsState = null; inkState = null; oilState = null; networkState = null; pulseState = null; treeState = null;
            });
            if (resume) togglePlayPauseLife();
        });
      }

      function updateResizeButtonUI() {
        dom.btnResizeUp.dataset.resizeDirection = resizeIncreasing ? 'increase' : 'decrease';
        const label = getText(resizeIncreasing ? 'tooltip_resizeUp' : 'tooltip_resizeDown');
        dom.btnResizeUp.title = label;
        dom.btnResizeUp.setAttribute('aria-label', label);
      }

      function toggleResizeDirection() {
        resizeIncreasing = !resizeIncreasing;
        updateResizeButtonUI();
      }

      function resizeGrid(increase = false) {
        const seq = C.SIZES;
        let newSize;
        if (increase) {
            newSize = [...seq].reverse().find(size => size > n);
            if (newSize === undefined) newSize = seq[0];
        } else {
            newSize = seq.find(size => size < n);
            if (newSize === undefined) newSize = seq[seq.length - 1];
        }
        return resizeBoard(newSize);
    
    }
      




function syncDlaCrystalState() {
    if (!dlaState || dlaState.n !== n) {
        initializeDla();
        return;
    }
    dlaState.crystal.clear();
    dlaState.emptyIndices = [];

    boardState.forEach((tile, index) => {
        if (tile.k > 0 && !tile.isGold) {
            dlaState.crystal.add(index);
        } else {
dlaState.emptyIndices.push(index);
        }
    });
    // Undo, resizing or Contours may reopen a board whose walkers ran out.
    // Rebuild only then; ordinary drawing and mode cycling retain live walkers.
    if (!dlaState.walkers.length && dlaState.emptyIndices.length) initializeDla();
}


      function usesPolyrhythmPaletteFrames(slot) {
        return slot?.noIntermediateColors && slot.rotationFramesOnly &&
            !slot.blendSharedBeat && !slot.reduceFlicker && !slot.smoothTransition;
      }

      function gameLoop(timestamp) {
        if (!isLifePlaying) return;
        let transition=null, now, captureBeat=false;
        const slot=armedSimulation==='polyrhythm' ? polyrhythmSlots[polyrhythmIndex] : null;
        const paletteFrames=usesPolyrhythmPaletteFrames(slot) && !isMacroPlaying && !isExecutingMacroCommand;
        if (paletteFrames) {
            polyrhythmTransition=null;
            const state=currentPolyrhythmState();
            captureBeat=(state.phase+1)%polyrhythmRotationPeriod(state)===0;
            // Keep the visible frame across Pause and Resume, including a hidden swap.
            if (!captureBeat && !polyrhythmPaletteFrameVisible) renderToScreen(null,null,false,true);
        } else if ((slot?.smoothTransition || slot?.rotationFramesOnly) && !isMacroPlaying && !isExecutingMacroCommand) {
            now=timestamp ?? performance.now();
            transition=polyrhythmTransition ??= {
                from:makePolyrhythmFrame(),to:makePolyrhythmFrame(),hasFrom:false,ready:false,
                rotationsOnly:slot.rotationFramesOnly===true
            };
            const elapsed=now-(transition.tickAt??(now-1000/60));
            if (slot.smoothTransition && transition.tickAt!==undefined && elapsed+.5 < POLYRHYTHM_TRANSITION_MS) {
                if (transition.hasFrom) drawPolyrhythmTransition(transition,now);
                animationFrameId=requestAnimationFrame(gameLoop);
                return;
            }
            transition.tickAt=slot.smoothTransition && transition.tickAt!==undefined && elapsed<2*POLYRHYTHM_TRANSITION_MS
                ? transition.tickAt+POLYRHYTHM_TRANSITION_MS : now;
            const state=transition.rotationsOnly ? currentPolyrhythmState() : null;
            const period=state ? polyrhythmRotationPeriod(state) : 1;
            captureBeat=(state ? state.phase+1 : 1)%period===0;
            const beatMs=slot.smoothTransition ? POLYRHYTHM_TRANSITION_MS : Math.min(40,Math.max(1,elapsed));
            if ((captureBeat || !transition.hasFrom) && !preparePolyrhythmTransition(transition,beatMs*period)) {
                transition=null;
            }
        } else if (slot) polyrhythmTransition=null;
        const context = { n, currentBoardState: boardState, currentPalette: palette(), gameOfLifeRules, erosionRules, dlaState, dlaRules, contourRules,
            brightnessRules: evolutionTuning.brightnessEvo, dlaTuning: evolutionTuning.dla };
        let nextState;
        let didAdvance = true;
        let generationView = null;
        switch(armedSimulation) {
            case 'gameOfLife': nextState = Simulations.runGameOfLifeGeneration({ ...context, originalPalette: C.PALETTES[activePaletteIndex].originalColors }); boardState = nextState; break;
case 'brightnessEvo':
    if (brightnessEvoMode === 'contrast') {
        nextState = Simulations.runContrastGeneration(context);
    } else {
        nextState = Simulations.runBrightnessEvolution(context);
    }
    boardState = nextState;
    break;

            case 'polyrhythm': generationView=runPolyrhythmEvolution(!transition); break;
            case 'cymatics': boardState=runCymaticsEvolution(context); break;
                case 'ink': boardState=runInkEvolution(context); break;
                case 'oil': boardState=runOilEvolution(context); break;
                case 'pulseSparks': boardState=runPulseEvolution(); break;
                case 'network': boardState=runNetworkEvolution(context); break;
                case 'tree': boardState=runTreeEvolution(context); break;
                case 'fibonacci': boardState = runFibonacciEvolution(context); break;
            case 'islands': boardState = runIslandsGeneration(context, islandsSession); break;
            case 'gravitationalSort': nextState = Simulations.runGravitationalSortGeneration({...context, gravitationalSortRules:getActiveGravityRules()}); boardState = nextState; break;
            case 'erosion': nextState = Simulations.runErosionGeneration(context); boardState = nextState; break;
       case 'contour': 
                nextState = runContourEvolution(context);
                boardState = nextState; 
                break;

case 'spiral': 
                nextState = Simulations.runSpiralGeneration({ ...context, spiralRules: getActiveSpiralRules() });
                boardState = nextState; 
                break;
case 'magnet': 
    nextState = Simulations.runMagnetGeneration({ ...context, magnetRules, anchorLimit: effectiveMagnetAnchorLimit(), combinedField: effectiveMagnetCombinedField(), originalPalette: C.PALETTES[activePaletteIndex].originalColors });
    boardState = nextState; 
    break;

case 'sandpile': 
    nextState = Simulations.generateSandpile(boardState, palette(), getActiveChiFlowRules()).nextBoardState;
    boardState = nextState; 
    break;

case 'turing':
                runTuringEvolution();
                break;

case 'nudgeBrighter':
case 'nudgeDarker': {
    const timing = getNudgeTiming();
    const now = performance.now();
    const due = timing.intervalMs === 0 || now - lastNudgeTime >= timing.intervalMs;
    if (due) {
        applyNudgeLogic(armedSimulation === 'nudgeBrighter' ? 1 : -1);
        lastNudgeTime = now;
    }
    // New logs count shifts. Original unmarked logs counted every animation frame.
    didAdvance = due || timing.legacyFrames === true;
    break;
}



            case 'dla':
const currentDlaRules = { ...dlaRules, colorGenetics: dlaMode === 'genetics' };
const dlaContext = { ...context, dlaRules: currentDlaRules };
const { nextBoardState, nextDlaState } = Simulations.runDlaGeneration(dlaContext);
boardState = nextBoardState;
dlaState = nextDlaState;
break;
            case 'breathe': break; // This loop only handles discrete simulations. Breathe uses animationLoop.

        }
        if (paletteFrames) {
            if (captureBeat) renderToScreen(null,null,false,true);
        } else if (transition) {
            if (captureBeat) {
                capturePolyrhythmFrame(transition.to,transition);
                transition.ready=true;
            }
            drawPolyrhythmTransition(transition,now);
        } else if (armedSimulation !== 'nudgeBrighter' && armedSimulation !== 'nudgeDarker') {
            renderToScreen(null,generationView?.previousColors,armedSimulation==='polyrhythm');
        }

        if (didAdvance) currentGenerationCount++; // Count actual Nudge shifts; other simulations are unchanged.
            
                    // --- MACRO INTERCEPTOR: בדיקה אם המאקרו ממתין לדור הזה ---
                    if (isMacroPlaying && macroTimerId === null && currentMacroStep < macroQueue.length) {
                        let nextAction = macroQueue[currentMacroStep];
                        while (nextAction && nextAction.isGenBased && currentGenerationCount >= nextAction.targetGen && !replayWindBatch?.ending) {
                            executeMacroAction(nextAction);
                            currentMacroStep++;
                            if (currentMacroStep >= macroQueue.length) {
                                finishMacroPlayback();
                                break;
                            }
                            nextAction = macroQueue[currentMacroStep];
// אם הפעולה הבאה מבוססת זמן (כמו שרטוט מברשת לאחר עצירה), נחזיר את השליטה לטיימר!
                if (nextAction && !nextAction.isGenBased) {
                        // תיקון: מחשבים את חזרת הטיימר ביחס לפעולה שהרגע הסתיימה
                        const completedAction = macroQueue[currentMacroStep - 1];
                        macroStartTime = performance.now() - completedAction.delta;
                        scheduleNextMacroStep();
                    }   


            }
                    }
                    // -----------------------------------------------------------
            
                    if (isLifePlaying) {
                            animationFrameId = requestAnimationFrame(gameLoop);
                    }
                  }


      function stepForward() {
        if (isLifePlaying || armedSimulation === 'breathe') return;
        if(armedSimulation==='tree'&&!experimentalSimulations.visible('tree')&&!isMacroPlaying&&!isExecutingMacroCommand){disarmHiddenExperiment('tree');return;}
        
        // --- תוספת: תיעוד מורחב ב-Art Logger כולל מצב וחוקים ---
        let simDetails = "No specific rules mapping";
        if (armedSimulation === 'gameOfLife') simDetails = JSON.stringify(getGameOfLifeRecordingRules());
        else if (armedSimulation === 'gravitationalSort') simDetails = JSON.stringify(getGravityRecordingRules());
        else if (armedSimulation === 'polyrhythm') simDetails=JSON.stringify(getPolyrhythmState());
        else if (armedSimulation === 'cymatics') simDetails=JSON.stringify(getCymaticsSnapshot());
        else if (armedSimulation === 'ink') simDetails=JSON.stringify(getInkSnapshot());
        else if (armedSimulation === 'oil') simDetails=JSON.stringify(getOilSnapshot());
        else if (armedSimulation === 'pulseSparks') simDetails=JSON.stringify(getPulseSnapshot());
        else if (armedSimulation === 'network') simDetails=JSON.stringify(getNetworkSnapshot());
        else if (armedSimulation === 'tree') simDetails=JSON.stringify(getTreeSnapshot());
        else if (armedSimulation === 'fibonacci') simDetails = JSON.stringify(getFibonacciState());
        else if (armedSimulation === 'islands') simDetails = JSON.stringify(islandsSession);
        else if (armedSimulation === 'erosion') simDetails = JSON.stringify(getErosionRecordingRules());
        else if (armedSimulation === 'dla') simDetails = JSON.stringify({ ...dlaRules, mode: dlaMode, tuning: evolutionTuning.dla });
        else if (armedSimulation === 'contour') simDetails = JSON.stringify(getContourRecordingRules());
        else if (armedSimulation === 'spiral') simDetails = JSON.stringify(getActiveSpiralRules());
        else if (armedSimulation === 'magnet') simDetails = JSON.stringify(getMagnetRecordingRules());
        else if (armedSimulation === 'sandpile') simDetails = JSON.stringify(getChiFlowRecordingRules());
        else if (armedSimulation === 'turing') simDetails = JSON.stringify(getTuringRecordingRules());
        else if (armedSimulation === 'nudgeBrighter' || armedSimulation === 'nudgeDarker') simDetails = JSON.stringify(getNudgeTiming());
        else if (armedSimulation === 'brightnessEvo') simDetails = JSON.stringify({ mode: brightnessEvoMode, tuning: evolutionTuning.brightnessEvo });
        
        window.logArtEvent('STEP FORWARD', `Armed: ${armedSimulation} | Sort: ${currentSortMethod} | Rules: ${simDetails}`);
                // --------------------------------------------------------

        performAction(() => {
      if (armedSimulation === 'dla') {
                syncDlaCrystalState();
            }
      
            const context = { n, currentBoardState: boardState, currentPalette: palette(), gameOfLifeRules, erosionRules, dlaState, dlaRules, contourRules,
            brightnessRules: evolutionTuning.brightnessEvo, dlaTuning: evolutionTuning.dla };
            let generationView = null;
            
            switch(armedSimulation) {
                case 'gameOfLife': 
                    boardState = Simulations.runGameOfLifeGeneration({ ...context, originalPalette: C.PALETTES[activePaletteIndex].originalColors });
                    break;
case 'brightnessEvo': 
    if (brightnessEvoMode === 'contrast') {
        boardState = Simulations.runContrastGeneration(context);
    } else {
        boardState = Simulations.runBrightnessEvolution(context);
    }
    break;

                case 'polyrhythm': generationView=runPolyrhythmEvolution(); break;
                case 'cymatics': boardState=runCymaticsEvolution(context); break;
                case 'ink': boardState=runInkEvolution(context); break;
                case 'oil': boardState=runOilEvolution(context); break;
                case 'pulseSparks': boardState=runPulseEvolution(); break;
                case 'network': boardState=runNetworkEvolution(context); break;
                case 'tree': boardState=runTreeEvolution(context); break;
                case 'fibonacci': boardState = runFibonacciEvolution(context); break;
                case 'islands':
                    boardState = runIslandsGeneration(context, islandsSession);
                    break;
                case 'gravitationalSort': 
                    boardState = Simulations.runGravitationalSortGeneration({...context, gravitationalSortRules:getActiveGravityRules()});
                    break;
                case 'erosion': 
                    boardState = Simulations.runErosionGeneration(context); 
                    break;
            
case 'contour': 
                boardState = runContourEvolution(context);
                break;

case 'spiral': 
                boardState = Simulations.runSpiralGeneration({ ...context, spiralRules: getActiveSpiralRules() });
                break;


case 'magnet': 
    boardState = Simulations.runMagnetGeneration({ n, currentBoardState: boardState, currentPalette: palette(), magnetRules, anchorLimit: effectiveMagnetAnchorLimit(), combinedField: effectiveMagnetCombinedField(), originalPalette: C.PALETTES[activePaletteIndex].originalColors });
    break;



                case 'sandpile': 
    boardState = Simulations.generateSandpile(boardState, palette(), getActiveChiFlowRules()).nextBoardState;
    break;

case 'turing':
                    runTuringEvolution();
                    break;

case 'nudgeBrighter':
                    applyNudgeLogic(1);
                    break;
case 'nudgeDarker':
                    applyNudgeLogic(-1);
                    break;



            case 'dla':
const currentDlaRules = { ...dlaRules, colorGenetics: dlaMode === 'genetics' };
const dlaContext = { ...context, dlaRules: currentDlaRules };
const { nextBoardState, nextDlaState } = Simulations.runDlaGeneration(dlaContext);
boardState = nextBoardState;
dlaState = nextDlaState;
break;
                // No case for 'breathe' as it has no steps
            }
            renderToScreen(null,generationView?.previousColors);
            if (generationView) requestAnimationFrame(() => {
                if (!isLifePlaying && armedSimulation==='polyrhythm') renderToScreen(null);
            });
        });
      }
      
function pauseLife() {
          if (!isLifePlaying) return;
          finishBrushGesture();
          window.logArtEvent('PAUSE', '---');
          isLifePlaying = false;
          setSimulationRunning(false);updateTreeGrowthDebug();
          cancelAnimationFrame(animationFrameId); // Stops gameLoop
          animationFrameId = null;
          if (armedSimulation==='polyrhythm' && !polyrhythmPaletteFrameVisible &&
              (polyrhythmSlots[polyrhythmIndex].blendSharedBeat || polyrhythmDisplayHistory || polyrhythmTransition)) {
              polyrhythmTransition=null;
              renderToScreen(null);
          }
          // animationLoop will stop itself on its next frame because isLifePlaying is false

          if (simulationStartState) {
              const simulationEndState = getCurrentState({ forHistory: true });
              if (simulationHasBrushInput || !areStatesEqual(simulationStartState, simulationEndState, {
                  ignoreDlaPreferences: !isExecutingMacroCommand && !isMacroPlaying
              })) {
                  pushHistory({ before: simulationStartState, after: simulationEndState });
              }
              simulationStartState = null; // Reset for the next session
          }
          liveWindSegmentStart = null;
          simulationHasBrushInput = false;

          dom.iconPlay.style.display = 'block';
          dom.iconPause.style.display = 'none';
          if (armedSimulation && armedSimulation !== 'breathe') dom.btnStepForward.disabled = false;
          
          // מחזירים לפעולה את כל כפתורי הסימולציה
          const simButtons = [
              dom.btnGameOfLife, dom.btnBrightnessEvo, dom.btnShowBreatheMenu, dom.btnIslands, dom.btnCymatics, dom.btnPolyrhythm, dom.btnPolyrhythmCircles, dom.btnInk, dom.btnColorVortices, dom.btnPulseSparks, dom.btnNetwork, dom.btnTree, dom.btnFibonacci,
              dom.btnGravitationalSort, dom.btnErosion, dom.btnDla, 
              dom.btnContour, dom.btnSandpile, dom.btnTuring, 
              dom.btnSpiral, dom.btnMagnetModes, dom.btnNudgeBrighter, dom.btnNudgeDarker
          ].filter(Boolean);
          
          simButtons.forEach(btn => btn.disabled = false);
          updateUndoRedoButtons();
      }



      
      function togglePlayPauseLife({ deferFirstGeneration = false } = {}) {
//        if (isMacroPlaying) return; // לא מאפשרים לגעת בסימולציות כשהמאקרו רץ

        if (isLifePlaying) {
            pauseLife();
            return;
        }
        if (!armedSimulation) return;
        if(armedSimulation==='tree'&&!experimentalSimulations.visible('tree')&&!isMacroPlaying&&!isExecutingMacroCommand){disarmHiddenExperiment('tree');return;}

        let cracksResumeBefore = null;
        if (armedSimulation === 'contour' && !isExecutingMacroCommand && !isMacroPlaying && cracksState?.version >= 3 && contourMode === 'cracks') {
            const resumed = prepareCracksResume({ n, currentBoardState:boardState, currentPalette:palette(), originalPalette:C.PALETTES[activePaletteIndex].originalColors, cracksBrush:getCracksBrush(), contourRules:{ ...contourRules, lineColor:'brush', material:getCracksMaterial(),growth:getCracksGrowth() } }, cracksState);
            if (resumed !== cracksState) { cracksResumeBefore = getCurrentState(); cracksState = resumed; }
        }
        window.logArtEvent('PLAY', getSimulationRecordingDetails());

        // רשימת כל כפתורי הסימולציה

       
          const simButtons = [
              dom.btnGameOfLife, dom.btnBrightnessEvo, dom.btnShowBreatheMenu, dom.btnIslands, dom.btnCymatics, dom.btnPolyrhythm, dom.btnPolyrhythmCircles, dom.btnInk, dom.btnColorVortices, dom.btnPulseSparks, dom.btnNetwork, dom.btnTree, dom.btnFibonacci,
              dom.btnGravitationalSort, dom.btnErosion, dom.btnDla, 
              dom.btnContour, dom.btnSandpile, dom.btnTuring, 
              dom.btnSpiral, dom.btnMagnetModes, dom.btnNudgeBrighter, dom.btnNudgeDarker
          ].filter(Boolean);

          // --- Handle Breathe Simulation (uses animationLoop) ---
          if (armedSimulation === 'breathe') {
              const BREATHE_SPEED = 0.0015;
              const cycleDuration = (2 * Math.PI) / BREATHE_SPEED;            
              if (!['random-cell', 'random-color'].includes(breatheEvoMode)) {
                  boardState.forEach(tile => {
                      tile.startDelay = Math.random() * cycleDuration;
                  });
              }

              randomBreatheSession = ['random-cell', 'random-color'].includes(breatheEvoMode)
                  ? Simulations.createRandomBreatheSession(boardState, breatheEvoMode, Math.random, evolutionTuning.breathe) : null;
              breatheStartTime = performance.now();
              simulationStartState = getCurrentState({ forHistory: true });
              simulationHasBrushInput = false;
              isLifePlaying = true;
              setSimulationRunning(true);updateTreeGrowthDebug();
              updateUndoRedoButtons();
              
              dom.iconPlay.style.display = 'none';
              dom.iconPause.style.display = 'block';
              dom.btnStepForward.disabled = true;
              
              // מכבים את כל הכפתורים למעט הכפתור של הנשימה
              simButtons.forEach(btn => {
                  if (btn.id !== 'btnShowBreatheMenu') {
                      btn.disabled = true;
                  }
              });

              startAnimationLoop(); // Start the smooth animation loop
              return; // Exit here, don't start gameLoop
          }

          // --- Handle Discrete Simulations (uses gameLoop) ---
          currentGenerationCount = 0; // איפוס מונה הדורות בכל פעם שלוחצים Play
          if ((armedSimulation === 'nudgeBrighter' || armedSimulation === 'nudgeDarker') && !getNudgeTiming().legacyFrames) {
              lastNudgeTime = -Infinity; // The first shift is immediate on each new run.
          }
          if (armedSimulation === 'dla') {
              syncDlaCrystalState();
          }

          simulationStartState = cracksResumeBefore ?? getCurrentState({ forHistory: true });
          simulationHasBrushInput = false;

          isLifePlaying = true;
          setSimulationRunning(true);updateTreeGrowthDebug();
          updateUndoRedoButtons();
          dom.iconPlay.style.display = 'none';
          dom.iconPause.style.display = 'block';
          dom.btnStepForward.disabled = true;
          
          // All discrete evolutions can hand off live, including DLA.
          // Breathing still requires a manual pause before entering/leaving.
          simButtons.forEach(btn => {
              btn.disabled = btn === dom.btnShowBreatheMenu;
          });

          // Install queued generation-one commands before the macro's first frame.
          if (isExecutingMacroCommand && (deferFirstGeneration || armedSimulation === 'gameOfLife' || armedSimulation === 'sandpile' || armedSimulation === 'islands' || armedSimulation === 'cymatics' || armedSimulation === 'polyrhythm' || armedSimulation === 'ink' || armedSimulation === 'oil' || armedSimulation === 'network' || armedSimulation === 'pulseSparks' || armedSimulation === 'tree' || armedSimulation === 'fibonacci' || (armedSimulation === 'contour' && typeof contourMode !== 'undefined' && contourMode === 'cracks'))) {
              animationFrameId = requestAnimationFrame(gameLoop);
          } else {
              gameLoop();
          }
      }

      
function getTuringVersion() {
    return isMacroPlaying || isExecutingMacroCommand ? replayTuringVersion : TURING_INTRO_VERSION;
}

function shouldKeepTuringRuntime() {
    return isMacroPlaying || isExecutingMacroCommand ? replayTuringHistory : turingRuntimeHistoryEnabled;
}

function getTuringHistoryPreview(currentPalette) {
    if (turingState?.intro?.palette === currentPalette) {
        return { intro: turingState.intro };
    }
    return turingHistoryPreview?.board === boardState && turingHistoryPreview.intro.palette === currentPalette
        ? turingHistoryPreview : null;
}

function snapshotTuringPreview(tiles) {
    const view = getTuringHistoryPreview(palette());
    if (!view) return null;
    const intro = { ...view.intro };
    for (let index = 0; index < tiles.length; index++) {
        const displayedRank = view.tiles ? view.tiles[index].k : turingState.lastBoardK[index];
        if (tiles[index].k === displayedRank) continue;
        if (intro.ranks === view.intro.ranks) intro.ranks = intro.ranks.slice();
        intro.ranks[index] = tiles[index].k;
    }
    return intro;
}

function setTuringRuntimeHistory(enabled) {
    turingRuntimeHistoryEnabled = enabled;
    try { localStorage.setItem(turingHistoryKey, String(enabled)); } catch {}
    recordLiveSimulationRules('turing');
}

function getTuringRecordingRules() {
    const version = getTuringVersion();
    return {
        ...(replayTuringRules ?? turingRules),
        ...(version >= 2 ? { turingVersion: version } : {}),
        ...(version >= 3 ? { runtimeHistory: shouldKeepTuringRuntime(), ...(!turingState ? { reseed: true } : {}) } : {})
    };
}

function runTuringEvolution() {
    turingHistoryPreview = null;
    const result = Simulations.runTuringGeneration({
        n, currentBoardState: boardState, currentPalette: palette(), turingState,
        turingRules: replayTuringRules ?? turingRules, turingVersion: getTuringVersion()
    });
    boardState = result.nextBoardState;
    turingState = result.nextTuringState;
}

function getSimulationRecordingDetails() {
        let simDetails = "No specific rules mapping";
        if (armedSimulation === 'gameOfLife') simDetails = JSON.stringify(getGameOfLifeRecordingRules());
        else if (armedSimulation === 'gravitationalSort') simDetails = JSON.stringify(getGravityRecordingRules());
        else if (armedSimulation === 'polyrhythm') simDetails=JSON.stringify(getPolyrhythmState());
        else if (armedSimulation === 'cymatics') simDetails=JSON.stringify(getCymaticsSnapshot());
        else if (armedSimulation === 'ink') simDetails=JSON.stringify(getInkSnapshot());
        else if (armedSimulation === 'oil') simDetails=JSON.stringify(getOilSnapshot());
        else if (armedSimulation === 'pulseSparks') simDetails=JSON.stringify(getPulseSnapshot());
        else if (armedSimulation === 'network') simDetails=JSON.stringify(getNetworkSnapshot());
        else if (armedSimulation === 'tree') simDetails=JSON.stringify(getTreeSnapshot());
        else if (armedSimulation === 'fibonacci') simDetails = JSON.stringify(getFibonacciState());
        else if (armedSimulation === 'islands') simDetails = JSON.stringify(islandsSession);
        else if (armedSimulation === 'erosion') simDetails = JSON.stringify(getErosionRecordingRules());
        else if (armedSimulation === 'dla') simDetails = JSON.stringify({ ...dlaRules, mode: dlaMode, tuning: evolutionTuning.dla });
        else if (armedSimulation === 'contour') simDetails = JSON.stringify(getContourRecordingRules());
        else if (armedSimulation === 'spiral') simDetails = JSON.stringify(getActiveSpiralRules());
        else if (armedSimulation === 'magnet') simDetails = JSON.stringify(getMagnetRecordingRules());
        else if (armedSimulation === 'sandpile') simDetails = JSON.stringify(getChiFlowRecordingRules());
        else if (armedSimulation === 'turing') simDetails = JSON.stringify(getTuringRecordingRules());
        else if (armedSimulation === 'nudgeBrighter' || armedSimulation === 'nudgeDarker') simDetails = JSON.stringify(getNudgeTiming());
        else if (armedSimulation === 'brightnessEvo') simDetails = JSON.stringify({ mode: brightnessEvoMode, tuning: evolutionTuning.brightnessEvo });
        else if (armedSimulation === 'breathe') simDetails = JSON.stringify({ mode: breatheEvoMode, tuning: evolutionTuning.breathe });

        return `Armed: ${armedSimulation} | Sort: ${currentSortMethod} | Rules: ${simDetails}`;
}

function recordLiveSimulationRules(simulation) {
    if (isLifePlaying && armedSimulation === simulation) {
        window.logArtEvent('SIMULATION_RULES', getSimulationRecordingDetails());
    }
}

      function getRandomGridPosition(n) {
        return { y: Math.floor(Math.random() * n), x: Math.floor(Math.random() * n) };
      }
      
      function getRandomEdgePosition(n) {
          const side = Math.floor(Math.random() * 4);
          let x, y;
          switch (side) {
              case 0: x = Math.floor(Math.random() * n); y = 0; break;
              case 1: x = n - 1; y = Math.floor(Math.random() * n); break;
              case 2: x = Math.floor(Math.random() * n); y = n - 1; break;
              case 3: x = 0; y = Math.floor(Math.random() * n); break;
          }
          return { x, y };
      }
      

function initializeDla() {
        const initialCrystal = new Set();
        boardState.forEach((tile, index) => {
            if (tile.k > 0 && !tile.isGold) {
                initialCrystal.add(index);
            }
        });

        // Existing artwork is the only seed. An empty board remains empty
        // until brush input supplies a crystal; entering DLA never paints it.

        // --- START: NEW EFFICIENT LOGIC ---
        // 1. Create a list of all empty indices by checking which ones are NOT in the crystal
        const emptyIndices = [];
        for (let i = 0; i < n * n; i++) {
            if (!initialCrystal.has(i)) {
                emptyIndices.push(i);
            }
        }

// Calculate walker count using a direct, pre-calibrated formula.
        let calculatedWalkers = Math.round(1.2 * n * Math.sqrt(n));

        // IMPORTANT: Ensure we don't create more walkers than there are empty spaces.
        const walkerCount = Math.min(calculatedWalkers, emptyIndices.length);


        const initialWalkers = [];
        for (let i = 0; i < walkerCount; i++) {
            if (emptyIndices.length === 0) break; // Stop if no empty space is left

            // 2. Pick a random starting position ONLY from the list of empty spots
            const randomIndexInEmptyList = Math.floor(Math.random() * emptyIndices.length);
            const boardIndex = emptyIndices[randomIndexInEmptyList];
            
            // Convert board index to {x, y} coordinates
            const y = Math.floor(boardIndex / n);
            const x = boardIndex % n;
            initialWalkers.push({ y, x });
        }
        
        // 3. Store the list of empty indices in the simulation state
        dlaState = { n, crystal: initialCrystal, walkers: initialWalkers, emptyIndices: emptyIndices, isInitialized: true, isFinished: false, lastWalkerIndex: 0 };
        // --- END: NEW EFFICIENT LOGIC ---
        
        renderToScreen(null);
      }




function isTornadoSelected() {
    return armedSimulation === 'spiral' && spiralMode === 'tornado';
}
function getActiveSpiralRules() {
    return vorticesModeFor('spiral', spiralMode) ? vorticesSpiralRules : spiralRules;
}
function getActiveGravityRules() {
    return vorticesModeFor('gravitationalSort', gsMode) ? vorticesGravityRules : gravitationalSortRules;
}
function getGravityRecordingRules() {
    const rules = getActiveGravityRules();
    return LINE_GRAVITY_MODES.includes(rules.direction)
        ? { ...rules, lineStrength: rules.lineStrength ?? rules.strength }
        : { ...rules };
}
function activeVorticesMode() {
    if (armedSimulation === 'gravitationalSort') return vorticesModeFor(armedSimulation, gsMode);
    if (armedSimulation === 'spiral') return vorticesModeFor(armedSimulation, spiralMode);
    return vorticesModeFor(armedSimulation);
}
function activeLayoutMode() {
    const circular = activeVorticesMode();
    if (circular) return circular;
    if (armedSimulation === 'cymatics') {
        const version = getCymaticsRules().resonanceVersion ?? CYMATICS_RESONANCE_MAPS.diagonal;
        return RESONANCE_MAPS.find(map => CYMATICS_RESONANCE_MAPS[map] === version);
    }
    if (armedSimulation === 'gravitationalSort' && LAYOUT_MODES.get(gsMode)?.origin === 'gravitationalSort') return gsMode;
    if (armedSimulation === 'spiral' && GEOMETRIC_FLOW_MODES.includes(spiralMode)) return spiralMode;
}
function layoutOwner(mode) {
    return modeLayout && mode && MODE_FAMILY_IDS.find(family => modeLayout.families[family].some(entry => entry.id === mode));
}
function assignedModes(family) {
    return modeLayout?.families[family];
}
function canUseModeLayout() {
    return !isBreathing && !(isLifePlaying && armedSimulation === 'breathe') && !isMacroLoaded && !isMacroPlaying && !isExecutingMacroCommand;
}
function activateLayoutMode(mode) {
    if (!canUseModeLayout() || !LAYOUT_MODES.has(mode) || activeLayoutMode() === mode) return;
    const { origin } = LAYOUT_MODES.get(mode);
    rememberCurrentCycle();
    if (origin === 'ink') {
        selectVorticesMode(mode);
    } else {
        const resume = isLifePlaying && (armedSimulation !== origin || layoutOwner(activeLayoutMode()) !== layoutOwner(mode));
        if (resume) pauseLife();
        if (armedSimulation !== origin) armSimulation(origin, { gravityEntry: mode, spiralEntry: mode });
        restoreCycleMode(origin, origin === 'cymatics' ? CYMATICS_RESONANCE_MAPS[mode] : mode);
        if (origin !== 'cymatics' || !isLifePlaying) window.logArtEvent('SIMULATION_RULES', getSimulationRecordingDetails());
        if (resume) togglePlayPauseLife();
    }
    cycleMemoryAfterReplay = false;
    cycleMemory.enterCycle(layoutOwner(mode));
    rememberCurrentCycle();
    refreshLayoutIcons();
}
function cycleLayoutFamily(family) {
    if (!canUseModeLayout()) return;
    const current = matchesEvolutionControl(family) ? activeLayoutMode() : undefined;
    const entries = assignedModes(family);
    const remembered = cycleMemory.entry(family, entries.find(entry => entry.inCycle)?.id);
    const next = nextLayoutMode(entries, current, remembered, isLifePlaying);
    if (!current) cycleMemory.clearPreview(family);
    if (next === undefined) {
        modeLayoutUI.openFamily(family);
    } else if (next === 'off') {
        selectVorticesMode('off');
        cycleMemory.finishCycle(family);
        refreshLayoutIcons();
    } else {
        activateLayoutMode(next);
    }
}
function refreshLayoutIcons() {
    if (!modeLayout || typeof cycleMemory === 'undefined') return false;
    const active = activeLayoutMode(), owner = layoutOwner(active);
    for (const family of MODE_FAMILY_IDS) {
        const button = document.getElementById(MODE_FAMILIES[family].button);
        const entries = assignedModes(family);
        const enabled = entries.filter(entry => entry.inCycle);
        const saved = cycleMemory.entry(family, enabled[0]?.id);
        const selected = owner === family;
        const mode = selected ? active : enabled.find(entry => entry.id === saved)?.id ?? enabled[0]?.id ?? entries[0]?.id;
        const display = mode ?? 'empty';
        if (!button.hasAttribute('data-mode-layout')) {
            for (const name of [...button.classList]) {
                if (name.startsWith('mode-')) button.classList.remove(name);
            }
            button.setAttribute('aria-keyshortcuts', 'Alt+ArrowUp');
        }
        if (button.dataset.modeLayout !== display) {
            const icon = modeLayoutIcon(mode);
            const previous = button.querySelector('[data-mode-layout-icon]');
            previous?.remove();
            if (icon) {
                icon.dataset.modeLayoutIcon = display;
                button.append(icon);
            }
            button.dataset.modeLayout = display;
        }
        button.classList.toggle('simulation-active', selected);
        button.setAttribute('aria-pressed', String(selected));
        button.title = getText(mode ? LAYOUT_MODES.get(mode).label : MODE_FAMILIES[family].label).split('\n')[0];
        button.setAttribute('aria-label', button.title);
    }
    return true;
}
function restoreSeparatePatternSlots() {
    if (!Object.keys(evolutionTessellationHomes).length) return false;
    evolutionSlots=restoreTessellationModes(evolutionSlots,evolutionTessellationHomes);
    evolutionTessellationHomes={};
    return true;
}

const EXPERIMENT_CIRCULAR_CYCLE = Object.freeze(['left']);
const EXPERIMENT_CIRCULAR_SETTINGS = Object.freeze(CIRCULAR_TOOLBAR_MODES.filter(mode => !GEOMETRIC_FLOW_MOVED_MODES.includes(mode)));
const usesExpandedGeometricFlow = () => !modeLayout && experimentalSimulations.visible('expandedGeometricFlow') && experimentalSimulations.visible('spiral');
const effectiveGeometricFlowCycle = () => usesExpandedGeometricFlow() ? EXPANDED_GEOMETRIC_FLOW_CYCLE : geometricFlowCycle;
const effectiveCircularCycle = () => usesExpandedGeometricFlow() ? EXPERIMENT_CIRCULAR_CYCLE : vorticesEnabledModes;
const isGeometricGravityMode = mode => mode === 'pinwheel' || usesExpandedGeometricFlow() && GEOMETRIC_FLOW_MOVED_MODES.includes(mode);

function activeEvolutionControl() {
    if (modeLayout) {
        const owner = layoutOwner(activeLayoutMode());
        if (owner) return owner;
    }
    if (armedSimulation==='polyrhythm') return activePolyrhythmControl();
    if (armedSimulation === 'fibonacci' && isPatternEvolution(fibonacciState?.mode)) {
        return experimentalSimulations.visible('patternsCombined') && TESSELLATION_MODES.includes(fibonacciState.mode)
            ? 'crystal' : fibonacciState.mode;
    }
    if (armedSimulation === 'gravitationalSort' && isGeometricGravityMode(gsMode)) return 'spiral';
    return activeVorticesMode() ? 'ink' : armedSimulation === 'ink' ? 'colorVortices' : armedSimulation;
}
function matchesEvolutionControl(simulation) {
    return activeEvolutionControl() === simulation || (isNudgeSimulation(simulation) && isNudgeSimulation());
}
function disarmHiddenExperiment(id) {
    const active = activeEvolutionControl();
    if (active !== id && !(id === 'patterns' && isPatternEvolution(active))) return;
    if (isLifePlaying) pauseLife();
    const wasFibonacci = armedSimulation === 'fibonacci';
    armSimulation(null);
    if (wasFibonacci) window.logArtEvent('Fibonacci Off', '---');
}

// Remember a selection, never an engine's running cursor or artwork.
function currentCycleMode(simulation) {
    if (assignedModes(simulation)) return layoutOwner(activeLayoutMode()) === simulation ? activeLayoutMode() : undefined;
    return ({gameOfLife:gameOfLifeMode,sandpile:chiFlowMode,gravitationalSort:gsMode,
        spiral:armedSimulation==='gravitationalSort'&&isGeometricGravityMode(gsMode)?gsMode:spiralMode,magnet:magnetMode,brightnessEvo:brightnessEvoMode,dla:dlaMode,
        breathe:breatheEvoMode,erosion:erosionRules.mode,islands:islandsSession?.mode??'classic',
        ink:activeEvolutionControl()==='ink'?activeVorticesMode():undefined,colorVortices:colorVorticesCycleMode(),contour:getCracksGrowth().area??'all',cymatics:getCymaticsRules().resonanceVersion??1,
        pulseSparks:currentPulsePreset(),
        polyrhythm:polyrhythmIndex,polyrhythmCircles:polyrhythmIndex,
        tree:getTreeRules().mode??'classic',
        crystal: typeof fibonacciState === 'undefined' ? undefined : fibonacciState?.mode,
        fibonacci: typeof fibonacciState === 'undefined' ? undefined : fibonacciState?.mode,
        nudgeBrighter:armedSimulation,nudgeDarker:armedSimulation})[simulation];
}
function rememberCurrentCycle() {
    if(selectingCycleMode||!cycleMemory.active())return;
    const selected = activeEvolutionControl();
    if(cycleMemoryAfterReplay){
        // A subsequent manual settings edit is a new choice; an untouched
        // playback result must never replace the user's remembered mode.
        if(cycleMemoryAfterReplay.simulation!==selected||cycleMemoryAfterReplay.mode===currentCycleMode(selected))return;
        cycleMemoryAfterReplay=false;
    }
    if(selected)cycleMemory.remember(selected,currentCycleMode(selected));
    if(windMode)cycleMemory.remember('wind',windSettings.mode);
}
function evolutionPreviewCycle(simulation) {
    const assigned = assignedModes(simulation);
    if (assigned) return assigned.filter(entry => entry.inCycle).map(entry => entry.id);
    switch (simulation) {
        case 'gravitationalSort': return gravityCycle;
        case 'polyrhythm': case 'polyrhythmCircles': return enabledPolyrhythmCycle(simulation);
        case 'spiral': return effectiveGeometricFlowCycle();
        case 'ink': return effectiveCircularCycle();
        case 'colorVortices': return COLOR_VORTICES_CYCLE;
        case 'cymatics': return resonanceCycle;
        case 'tree': return experimentalSimulations.visible('tree')?treeCycleModes(experimentalSimulations.visible('treeVariants')):[];
        case 'crystal': return experimentalSimulations.visible('patternsCombined') ? TESSELLATION_MODES : [];
        default: return previewCycleModes[simulation] ?? [];
    }
}
function previewEvolutionMode(simulation) {
    const modes = evolutionPreviewCycle(simulation);
    if (modes.length < 2) return;
    const current = modes.indexOf(cycleMemory.entry(simulation, modes[0]));
    const next = modes[(Math.max(0, current) + 1) % modes.length];
    cycleMemory.preview(simulation, next);
    refreshCycleIcons();
}
function evolutionPreviewModeLabel(id, mode, index) {
    if (assignedModes(id)) return getText(LAYOUT_MODES.get(mode).label).split('\n')[0];
    if (id === 'colorVortices') return fluidPresetCopy(FLUID_PRESETS.ink.find(preset => preset.id === mode), getCurrentLang())[0];
    const key = ({
        brightnessEvo: 'tuning_mode_' + mode, dla: 'tuning_mode_' + mode,
        erosion: { channels: 'erosion_channels', 'channels-solid': 'erosion_solid', legacy: 'erosion_legacy' }[mode],
        islands: mode === 'oil' ? 'tooltip_islands_oil' : 'tooltip_islands',
        contour: 'cracks_area_' + mode, tree:'tree_mode_'+mode,
        magnet: 'magnet_method_' + mode, fibonacci: 'fibonacci_' + mode, crystal: 'fibonacci_' + mode,
        nudgeBrighter: mode === 'nudgeDarker' ? 'help_nudge_backward' : 'help_nudge_forward',
        gravitationalSort: 'gs_direction_' + mode,
        spiral: mode === 'pinwheel' ? 'spiral_b' : 'spiral_' + mode,
        ink: VORTICES_MODES[mode]?.label,
        cymatics: 'cymatics_map_' + RESONANCE_MAPS.find(name => CYMATICS_RESONANCE_MAPS[name] === mode),
        gameOfLife: 'gol_preset_' + gameOfLifeSources[index]?.replace(/^btnGolPreset/, '').toLowerCase(),
        pulseSparks: pulsePresetLabel(mode),
        polyrhythm: 'polyrhythm_preset_' + POLYRHYTHM_PRESETS[mode]?.name,
        polyrhythmCircles: 'polyrhythm_preset_' + POLYRHYTHM_PRESETS[mode]?.name,
        sandpile: 'chi_preset_' + chiFlowSources[index]?.toLowerCase()
    })[id];
    return translations[key] ? getText(key).split('\n')[0] : '';
}
const evolutionPreviewTitles = new WeakMap();
function refreshEvolutionPreviewLabels() {
    for (const { id, button } of EVOLUTION_CATALOG) {
        const element = document.getElementById(button);
        if (!element) continue;
        const originalTitle = evolutionPreviewTitles.get(element);
        if (originalTitle !== undefined && element.title === element.getAttribute('aria-description')) {
            element.title = originalTitle;
        }
        evolutionPreviewTitles.delete(element);
        const mode = cycleMemory.previewFor(id);
        const modes = evolutionPreviewCycle(id);
        const index = modes.indexOf(mode);
        if (index < 0 || matchesEvolutionControl(id)) {
            element.removeAttribute('aria-description');
            continue;
        }
        const name = evolutionPreviewModeLabel(id, mode, index);
        const description = name ? getText('evolution_next_named_mode').replace('{mode}', () => name)
            : getText('evolution_next_mode').replace('{n}', index + 1).replace('{total}', modes.length);
        evolutionPreviewTitles.set(element, element.title);
        element.title = description;
        element.setAttribute('aria-description', description);
    }
}
function refreshCycleIcons() {
    updateBrightnessEvoButtonUI();updateDlaButtonUI();updateErosionButtonUI();
    updateGravitationalSortButtonUI();updateSpiralButtonUI();updateMagnetButtonUI();
    updateGameOfLifeButtonUI();updateChiFlowButtonUI();updateCymaticsButtonUI();
    updateContourButtonUI();updateBreatheEvoButtonUI();updateNudgeButtonUI();updateWindButtonUI();
    if(typeof updateInkButtonUI==='function')updateInkButtonUI();
    if(typeof updateNetworkButtonUI==='function')updateNetworkButtonUI();
    if(typeof updatePulseButtonUI==='function')updatePulseButtonUI();
    if(typeof updateTreeButtonUI==='function')updateTreeButtonUI();
    if (typeof updateFibonacciButtonUI === 'function') updateFibonacciButtonUI();
    updatePolyrhythmButtonUI();
    refreshEvolutionPreviewLabels();
}
function restoreCycleMode(simulation, mode) {
    switch(simulation){
        case 'gravitationalSort':
            if (gravitationalSortRules.direction !== mode) {
                delete gravitationalSortRules.polygonFlowPhase;
                delete gravitationalSortRules.lineStrength;
            }
            gsMode = gravitationalSortRules.direction = mode;
            break;
        case 'spiral':spiralMode=mode;spiralRules.method=mode;spiralRules.tornadoVersion=3;spiralRules.tornadoFrame=0;restorePolygonFlowPhase(spiralRules);break;
        case 'magnet':selectMagnetMode(mode);break;
        case 'tree':selectTreeMode(mode);break;
        case 'pulseSparks':selectPulsePreset(mode);break;
        case 'polyrhythm':case 'polyrhythmCircles':selectPolyrhythmSlot(mode);break;
        case 'colorVortices':selectColorVorticesPreset(mode);break;
        case 'crystal':
        case 'fibonacci': selectFibonacciMode(mode); break;
        case 'brightnessEvo':brightnessEvoMode=mode;break;
        case 'dla':dlaMode=mode;break;
        case 'breathe':breatheEvoMode=mode;break;
        case 'erosion':erosionRules.mode=mode;break;
        case 'gameOfLife':{
            const shared=Object.fromEntries(['genetics','deadColor'].filter(key=>Object.hasOwn(gameOfLifeRules,key)).map(key=>[key,gameOfLifeRules[key]]));
            gameOfLifeMode=mode;gameOfLifeRules={...cloneGameOfLifeRules(gameOfLifeCycle[['personal','shuffle','coral'].indexOf(mode)]),...shared};break;
        }
        case 'sandpile':tutorialChiFlowElectric=false;chiFlowMode=mode;chiFlowRules=cloneChiFlowRules(chiFlowCycle[['personal','ripples','nova'].indexOf(mode)]);break;
        case 'islands':setManualIslandsMode(mode);break;
        case 'contour':saveCracksSettings(getCracksMaterial(),{...getCracksGrowth(),area:mode});break;
        case 'cymatics':{
            const selected=selectCymaticsMap(getCymaticsRules(),mode,cymaticsFrequencies,cymaticsStrengths);
            saveCymaticsSettings(selected.rules,selected.frequencies,selected.strengths);break;
        }
        case 'nudgeBrighter':case 'nudgeDarker':armedSimulation=mode;break;
    }
}
function resetEvolutionCycle(simulation, {refresh=true} = {}) {
    if(isMacroLoaded||isMacroPlaying||isExecutingMacroCommand)return false;
    cycleMemory.clearPreview(simulation);
    const assigned = assignedModes(simulation);
    if (assigned) {
        const first = assigned.find(entry => entry.inCycle)?.id;
        if (!first) return false;
        cycleMemory.remember(simulation, first);
        if (matchesEvolutionControl(simulation)) activateLayoutMode(first);
        if (refresh) refreshLayoutIcons();
        return true;
    }
    const mode=simulation==='ink'?effectiveCircularCycle()[0]:simulation==='spiral'?effectiveGeometricFlowCycle()[0]:
        simulation==='gravitationalSort'?gravityCycle[0]:
        simulation==='cymatics'?resonanceCycle[0]:
        isPolyrhythmControl(simulation)?enabledPolyrhythmCycle(simulation)[0]:
        simulation==='crystal'?evolutionPreviewCycle(simulation)[0]:defaultEvolutionCycleMode(simulation);
    if(mode===undefined)return false;
    const selected=matchesEvolutionControl(simulation);
    cycleMemory.remember(simulation,mode);
    if(!selected){
        if(refresh)refreshCycleIcons();return true;
    }
    cycleMemoryAfterReplay=false;
    if(currentCycleMode(simulation)!==mode){
        if (simulation === 'ink') {
            selectVorticesMode(mode);
            rememberCurrentCycle();
            if (refresh) refreshCycleIcons();
            return true;
        }
        if (simulation === 'spiral' && (isGeometricGravityMode(currentCycleMode(simulation)) || isGeometricGravityMode(mode))) {
            selectGeometricFlowMode(mode);
            rememberCurrentCycle();
            if (refresh) refreshCycleIcons();
            return true;
        }
        // Breathe's existing mode changes require Pause. Other active engines
        // keep their current generation clock, just like normal live cycling.
        if(simulation==='breathe'&&isLifePlaying)pauseLife();
        const live=isLifePlaying;
        restoreCycleMode(simulation,mode);
        if(isNudgeSimulation(simulation))window.logArtEvent('Nudge Mode Changed',mode);
        else if(!live||!['cymatics','contour'].includes(simulation))window.logArtEvent('SIMULATION_RULES',getSimulationRecordingDetails());
    }
    rememberCurrentCycle();if(refresh)refreshCycleIcons();return true;
}
function resetAllEvolutionCycles() {
    if(isMacroLoaded||isMacroPlaying||isExecutingMacroCommand)return false;
    for(const {id} of EVOLUTION_CATALOG)resetEvolutionCycle(id,{refresh:false});
    refreshCycleIcons();return true;
}

function cycleMemoryTap(simulation, onTap) {
    rememberCurrentCycle();
    const firstMode=simulation==='gravitationalSort'?gravityCycle[0]:simulation==='cymatics'?resonanceCycle[0]:
        isPolyrhythmControl(simulation)?enabledPolyrhythmCycle(simulation)[0]:
        simulation==='spiral'?effectiveGeometricFlowCycle()[0]:simulation==='ink'?effectiveCircularCycle()[0]:simulation==='crystal'?evolutionPreviewCycle(simulation)[0]:undefined;
    const preview = cycleMemory.previewFor(simulation);
    const remembered = preview !== undefined && !evolutionPreviewCycle(simulation).includes(preview)
        ? cycleMemory.recall(simulation) : cycleMemory.entry(simulation, firstMode);
    return ()=>{
        selectingCycleMode=true;
        try {
            const selected=matchesEvolutionControl(simulation);
            if (!selected && preview !== undefined) cycleMemory.clearPreview(simulation);
            if(!selected&&remembered!==undefined&&(simulation!=='ink'||effectiveCircularCycle().includes(remembered))&&
                (simulation!=='colorVortices'||COLOR_VORTICES_CYCLE.includes(remembered))&&
                (simulation!=='spiral'||effectiveGeometricFlowCycle().includes(remembered))&&
                (simulation!=='gravitationalSort'||gravityCycle.includes(remembered))&&
                (simulation!=='cymatics'||resonanceCycle.includes(remembered))&&
                (simulation!=='tree'||evolutionPreviewCycle('tree').includes(remembered))&&
                (!isPolyrhythmControl(simulation)||enabledPolyrhythmCycle(simulation).includes(remembered))){
                if (simulation === 'ink') selectVorticesMode(remembered);
                else if (simulation === 'colorVortices') {
                    armSimulation('ink');
                    selectColorVorticesPreset(remembered);
                    window.logArtEvent('SIMULATION_RULES',getSimulationRecordingDetails());
                }
                else if (simulation === 'spiral' && (preview !== undefined || remembered === 'left' || isGeometricGravityMode(remembered))) {
                    selectGeometricFlowMode(remembered);
                } else {
                    // The same engine may already be armed on the circular modes button.
                    if (isPolyrhythmControl(simulation)) {
                        if (armedSimulation!=='polyrhythm') armSimulation('polyrhythm');
                        else polyrhythmState=null;
                        selectPolyrhythmSlot(remembered);
                    }
                    else if (simulation === 'fibonacci' || simulation === 'crystal') activateFibonacciControl(remembered);
                    else {
                        if (armedSimulation !== simulation) armSimulation(simulation);
                        restoreCycleMode(simulation,remembered);
                    }
                    // Existing context commands keep recipes independent of this preference.
                    window.logArtEvent('SIMULATION_RULES',getSimulationRecordingDetails());
                }
            }else onTap();
            if(selected&&armedSimulation===null)cycleMemory.finishCycle(simulation);
            else if(matchesEvolutionControl(simulation))cycleMemory.enterCycle(simulation);
        }finally{
            selectingCycleMode=false;cycleMemoryAfterReplay=false;
            rememberCurrentCycle();refreshCycleIcons();
        }
    };
}

// Live handoff reuses PAUSE/selection/PLAY so each run keeps its own
// generations, rules and Undo boundary. Only breathing retains manual Pause.
function handleEvolutionTap(simulation, onTap) {
    if(simulation==='tree'&&!experimentalSimulations.visible('tree')&&!isMacroPlaying&&!isExecutingMacroCommand)return;
    if (assignedModes(simulation)) {
        cycleLayoutFamily(simulation);
        return;
    }
    if (isMacroLoaded && !isExecutingMacroCommand && (simulation === 'fibonacci' || isPatternEvolution(simulation) || armedSimulation === 'fibonacci')) stopMacro();
    if (typeof cycleMemory !== 'undefined' && (cycleMemory.active() || cycleMemory.previewFor(simulation) !== undefined)) {
        onTap = cycleMemoryTap(simulation, onTap);
    }
    if (!isLifePlaying || matchesEvolutionControl(simulation)) {
        onTap();
        return;
    }
    if (armedSimulation === 'breathe' || simulation === 'breathe') return;
    pauseLife();
    onTap();
    if (matchesEvolutionControl(simulation) && !isLifePlaying) togglePlayPauseLife();
}

function armSimulation(simulationName, { recordIslandsStart = true, spiralEntry = isExecutingMacroCommand ? 'b' : 'radial', gravityEntry = 'up', fibonacciEntry, preservePulsePreferences = false, preserveTreePreferences = false } = {}) {
    if(simulationName==='tree'&&!experimentalSimulations.visible('tree')&&!isMacroPlaying&&!isExecutingMacroCommand)return;
    if (isLifePlaying) return;
    if (!isExecutingMacroCommand) { replayInkRules=null; replayOilRules=null; replayNetworkRules=null;replayPulseRules=null; replayTreeRules=null; replayTreeBrush=null; replayCymaticsRules=null; replayCracksMaterial = null; replayCracksGrowth = null; replayCracksBrush = null; }

    // --- MACRO KILL SWITCH ---
    // אם לחצו על כפתור סימולציה באופן ידני (ולא מתוך פקודת מאקרו), אנחנו משמידים את המאקרו הטעון
    if (isMacroLoaded && !isExecutingMacroCommand) {
        stopMacro();
    }
    // -------------------------

    if(typeof cycleMemory!=='undefined'&&cycleMemory.active())rememberCurrentCycle();
    polyrhythmTransition=null;
    tutorialChiFlowElectric = false;
    const currentlyArmed = armedSimulation;
    const isTogglingOff = currentlyArmed === simulationName && fibonacciEntry === undefined;

    // --- RESET ALL STATES ---
    // כאן אנחנו מאפסים את הזיכרון של כל הכפתורים המחזוריים לפני שנדליק משהו חדש
    armedSimulation = null;
    brightnessEvoMode = 'off';
    dlaMode = 'off';
    breatheEvoMode = 'off';
    turingState = null; turingHistoryPreview = null; polyrhythmState = null; inkState = null; oilState = null; networkState = null; pulseState = null; treeState = null; fibonacciState = null;
    gsMode = 'off'; // איפוס הגרביטציה
    spiralMode = 'off'; // איפוס הספירלה (התיקון לבאג)
magnetMode = 'off';
if (typeof updateMagnetButtonUI === 'function') updateMagnetButtonUI();

const simButtons = [dom.btnGameOfLife, dom.btnBrightnessEvo, dom.btnShowBreatheMenu, dom.btnIslands, dom.btnCymatics, dom.btnPolyrhythm, dom.btnPolyrhythmCircles, dom.btnInk, dom.btnColorVortices, dom.btnPulseSparks, dom.btnNetwork, dom.btnTree, dom.btnFibonacci, dom.btnGravitationalSort, dom.btnErosion, dom.btnDla, dom.btnContour, dom.btnSandpile, dom.btnTuring, dom.btnSpiral, dom.btnMagnetModes, dom.btnNudgeBrighter, dom.btnNudgeDarker].filter(Boolean);

    simButtons.forEach(btn => btn.classList.remove('simulation-active'));
    
    // כיבוי ויזואלי של כל הכפתורים
    updateBrightnessEvoButtonUI();
    updateDlaButtonUI();
    updateErosionButtonUI();
    if (typeof updateContourButtonUI === 'function') updateContourButtonUI();
    if(typeof updateCymaticsButtonUI==='function')updateCymaticsButtonUI();
    if(typeof updateInkButtonUI==='function')updateInkButtonUI();
    if(typeof updateNetworkButtonUI==='function')updateNetworkButtonUI();
    if(typeof updatePulseButtonUI==='function')updatePulseButtonUI();
    if(typeof updateTreeButtonUI==='function')updateTreeButtonUI();
    if (typeof updateFibonacciButtonUI === 'function') updateFibonacciButtonUI();
    updateBreatheEvoButtonUI();
    if (typeof updateGravitationalSortButtonUI === 'function') updateGravitationalSortButtonUI();
    if (typeof updateSpiralButtonUI === 'function') updateSpiralButtonUI();
    
    dom.btnPlayPauseLife.disabled = true;
    dom.btnStepForward.disabled = true;
    // --- END RESET ---



// אם אנחנו מדליקים סימולציה (ולא רק מכבים אותה)
if (!isTogglingOff && simulationName !== null) {
    armedSimulation = simulationName;
    if (simulationName === 'ink')inkState=createInkState(n);
    if (simulationName === 'fibonacci') {
        const seed = isExecutingMacroCommand ? 0 : Math.floor(Math.random() * 2 ** 32);
        resetFibonacciRuntime({ orientation: seed & 3, seed, crystalSettings: fibonacciCrystalSettings }, fibonacciEntry);
    }
    if (simulationName === 'oil')oilState=createOilState(n);
    if (simulationName === 'pulseSparks') pulseState=createPulseState(n);
    if (simulationName === 'network') networkState = createNetworkState(n);
    if (simulationName === 'cymatics')cymaticsState=createCymaticsState(n);
    if (simulationName === 'tree') {
        treeState=isMacroPlaying||isExecutingMacroCommand?createTreeState(n):createTreeSession(n);
        // History re-entry retains the user's mode, just as Network does.
        if(!isMacroPlaying&&!isExecutingMacroCommand&&!preserveTreePreferences)treeRules=selectTreePreferencesMode(treeRules,DEFAULT_TREE_CYCLE_MODE);
    }
    if (simulationName === 'contour') {
        contourMode = 'cracks';
        cracksState = isMacroPlaying || isExecutingMacroCommand ? null : createCracksSession(n);
    }
    if (simulationName === 'islands') {
        islandsSession = createIslandsSession(undefined, evolutionTuning.islands);
        if (!isExecutingMacroCommand && recordIslandsStart) {
            logIslandsSessionStart();
        }
    }

        // === MINIMAL FIX: איפוס caches של מגנט אחרי כל החלפה של סימולציה ===
        if (typeof Simulations.resetMagnetCaches === 'function') {
            Simulations.resetMagnetCaches();
        }

    // === MINIMAL FIX: איפוס cache של Gravitational Sort בלבד ===
    if (typeof Simulations !== 'undefined' && typeof Simulations.resetGravitationalSortCaches === 'function') {
        Simulations.resetGravitationalSortCaches();
    }



        // הגדרת דיפולט (ברירת מחדל) לכפתורים מחזוריים כשהם נדלקים
        if (simulationName === 'sandpile') {
            chiFlowMode = 'personal';
            chiFlowRules = cloneChiFlowRules(chiFlowCycle[0]);
        }
        if (simulationName === 'gameOfLife') {
            const genetics = gameOfLifeRules.genetics;
            const deadColor = gameOfLifeRules.deadColor;
            gameOfLifeMode = 'personal';
            gameOfLifeRules = cloneGameOfLifeRules(gameOfLifeCycle[0]);
            if (genetics === 'palette-order') gameOfLifeRules.genetics = genetics;
            if (deadColor === 'luminance') gameOfLifeRules.deadColor = deadColor;
        }
        if (simulationName === 'brightnessEvo') {
            brightnessEvoMode = 'brightness';
        }
        if (simulationName === 'dla') {
            dlaMode = 'genetics';
            initializeDla();
        }
        if (simulationName === 'breathe') {
            breatheEvoMode = 'solo';
        }
        if (simulationName === 'gravitationalSort') {
            gsMode = gravityEntry;
            if (!vorticesModeFor('gravitationalSort', gravityEntry)) {
                gravitationalSortRules.direction = gravityEntry;
                delete gravitationalSortRules.polygonFlowPhase;
                delete gravitationalSortRules.lineStrength;
            }
        }

if (simulationName === 'spiral') {
    spiralMode = spiralEntry;
    if (!vorticesModeFor('spiral', spiralEntry)) {
        spiralRules.method = spiralEntry;
        restorePolygonFlowPhase(spiralRules);
    }
}


if (simulationName === 'magnet') {
    selectMagnetMode(MAGNET_CYCLE[1]);
}


        // צביעת הכפתור הנבחר במסגרת פעילה (זהב)
        const buttonToActivate = simButtons.find(btn => btn.id.toLowerCase().includes(simulationName.toLowerCase()));
        if (buttonToActivate) {
            buttonToActivate.classList.add('simulation-active');
        }
        
        // הדלקה ויזואלית של האייקונים בכפתורים המחזוריים
        updateBrightnessEvoButtonUI();
        updateDlaButtonUI();
        updateErosionButtonUI();
        updateBreatheEvoButtonUI();
        if (typeof updateGravitationalSortButtonUI === 'function') updateGravitationalSortButtonUI();
        if (typeof updateSpiralButtonUI === 'function') updateSpiralButtonUI();

        dom.btnPlayPauseLife.disabled = false;
        dom.btnStepForward.disabled = false;


// מניעת כפתור 'צעד קדימה' בנשימה (שעובדת על אנימציה רציפה)
        if (simulationName === 'breathe') {
            dom.btnStepForward.disabled = true;
        }

    
    }
    if(typeof cycleMemory!=='undefined'&&cycleMemory.active())refreshCycleIcons();
    updateNudgeButtonUI();
    updateGameOfLifeButtonUI();
    updateChiFlowButtonUI();
    if (typeof updateContourButtonUI === 'function') updateContourButtonUI();
    if(typeof updateCymaticsButtonUI==='function')updateCymaticsButtonUI();
    if(typeof updateInkButtonUI==='function')updateInkButtonUI();
    if(typeof updateNetworkButtonUI==='function')updateNetworkButtonUI();
    if(typeof updatePulseButtonUI==='function')updatePulseButtonUI();
    if(typeof updateTreeButtonUI==='function')updateTreeButtonUI();
    if (typeof updateFibonacciButtonUI === 'function') updateFibonacciButtonUI();
    updatePolyrhythmButtonUI();
    showContourBrushAnchor = false;
    updateBrushAnchorIndicator();
    if (polyrhythmPaletteFrameVisible) renderToScreen(null);
}

      
      function setBrushMode(isBrushOn, continuous = false) {
          isBrushModeOn = isBrushOn;
          isContinuousBrushOn = isBrushOn && continuous;
          dom.btnBrushMode.classList.toggle('brush-on', isBrushOn && !isContinuousBrushOn);
          dom.btnBrushMode.classList.toggle('brush-continuous', isContinuousBrushOn);
          const newTitle = getBrushModeTitle();
          dom.btnBrushMode.title = newTitle;
          dom.btnBrushMode.setAttribute('aria-label', newTitle);
          if (pointerState.dragSourceIndex !== null) pointerState.dragSourceIndex = null;
          pointerState.lineAnchorIndex = -1;
          pointerState.lineRestartPending = pointerState.id !== null;
      }

      function getBrushModeTitle() {
          return getText(isContinuousBrushOn ? 'brushMode_continuous' : isBrushModeOn ? 'brushMode_paint' : 'brushMode_copy');
      }
      
      function toggleBrushMode() {
          if (!isBrushModeOn) setBrushMode(true);
          else if (!isContinuousBrushOn) setBrushMode(true, true);
          else setBrushMode(false);
      }

      function openSaveModalWithPreview() {
        if (isLifePlaying) return;
        dom.btnSave.disabled = true;
        canvas.toBlob((blob) => {
            dom.btnSave.disabled = false;
            if (!blob || isLifePlaying) return;
            modals.clearSaveStatus();
            dom.imagePreview.src = URL.createObjectURL(blob);
            dom.fileNameInput.value = C.PALETTES[activePaletteIndex]?.name || getText('saveModal_defaultFilename');
            dom.saveSmoothImage.checked = isSmoothRendering && isSmoothDisplayAvailable(n, separatorPx);
            dom.saveGlowImage.checked = isSoftBloom;
            document.getElementById('saveImageOptions').open = false;
            dom.saveModal.classList.add('modal-visible');
        }, 'image/png');
      }

      function getSanitizedFileName(extension) {
        let defaultName = C.PALETTES[activePaletteIndex]?.originalName === 'Default' ? getText('saveModal_defaultFilename') : C.PALETTES[activePaletteIndex]?.name;
        let fileName = dom.fileNameInput.value.trim() || defaultName || 'Creation';
        return fileName.replace(/[<>:"/\\|?*]/g, '_') + `.${extension}`;
      }




// "כלי עזר" קטן שמבצע את ההורדה הישירה למחשב
      function triggerDownload(file) {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(file);
        link.download = file.name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);
      }

      // הפונקציה הראשית החדשה שמחליפה את הקודמת
      async function shareOrDownloadImage() {
        const smoothExport = dom.saveSmoothImage.checked;
        const glowExport = dom.saveGlowImage.checked;
        const glowIntensity = softBloomIntensity;
        const originalButtonText = dom.btnSaveImage.innerHTML;
        dom.btnSaveImage.innerHTML = `
            <svg class="animate-spin h-5 w-5 text-black" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
        `;
        dom.btnSaveImage.disabled = true;
        
        // שלב א': יצירת התמונה באיכות גבוהה (נשאר ללא שינוי)
        const exportSize = 4096;
        const borderSize = Math.round(exportSize * 0.01); 
        const drawingAreaSize = exportSize - (borderSize * 2);

        const offscreenCanvas = document.createElement('canvas');
        offscreenCanvas.width = exportSize;
        offscreenCanvas.height = exportSize;
        const offscreenCtx = offscreenCanvas.getContext('2d');
        
        await new Promise(resolve => setTimeout(() => {
            offscreenCtx.fillStyle = '#000000';
            offscreenCtx.fillRect(0, 0, exportSize, exportSize);
            offscreenCtx.save();
            offscreenCtx.translate(borderSize, borderSize);
            // Match the on-screen proportions only for separated PNG exports.
            // Pass a local width: never alter the board's stored separator value.
            const displaySeparatorPx = getRenderedSeparatorWidth();
            const exportSeparatorPx = displaySeparatorPx > 0 && canvas.clientWidth > 0
                ? displaySeparatorPx * drawingAreaSize / canvas.clientWidth : displaySeparatorPx;
            renderBoard(offscreenCtx, drawingAreaSize, drawingAreaSize, null, smoothExport, exportSeparatorPx);
            if (glowExport) compositeSoftBloom(offscreenCtx, offscreenCanvas, {
                intensity: glowIntensity, referenceWidth: canvas.clientWidth,
                sourceX: borderSize, sourceY: borderSize, width: drawingAreaSize, height: drawingAreaSize
            });
            offscreenCtx.restore();
            resolve();
        }, 50));
        
        const blob = await new Promise(resolve => offscreenCanvas.toBlob(resolve, 'image/png'));
        
        if (!blob) {
            alert("Error creating high-quality image.");
            dom.btnSaveImage.innerHTML = originalButtonText;
            dom.btnSaveImage.disabled = false;
            return;
        }

        const fileName = getSanitizedFileName('png');
        const imageFile = new File([blob], fileName, { type: 'image/png' });
        const shareData = {
            files: [imageFile],
            title: fileName.replace('.png', ''),
            text: 'נוצר באמצעות האפליקציה',
        };

        // שלב ב': בדיקה אם המכשיר תומך בשיתוף
        if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
            // אם כן (מובייל) - פותחים את תפריט השיתוף
            try {
                await navigator.share(shareData);
            } catch (err) {
                if (err.name !== 'AbortError') {
                    console.error('Share API error:', err);
                    triggerDownload(imageFile); // אם השיתוף נכשל, נבצע הורדה רגילה
                }
            }
        } else {
            // אם לא (דסקטופ) - מבצעים הורדה ישירה
            triggerDownload(imageFile);
        }
        
        dom.btnSaveImage.innerHTML = originalButtonText;
        dom.btnSaveImage.disabled = false;
        modals.closeModal();
      }


      
      function restoreEvolutionTuningState(state, { preserveDlaPreferences = false } = {}) {
        if (!state.evolutionTuning) return;
        const previousBreatheMode = breatheEvoMode;
        const nextTuning = validateEvolutionTuning(state.evolutionTuning);
        for (const simulation of Object.keys(nextTuning)) Object.assign(evolutionTuning[simulation], nextTuning[simulation]);
        if (['off', 'brightness', 'contrast'].includes(state.brightnessEvoMode)) brightnessEvoMode = state.brightnessEvoMode;
        if (['off', 'solo', 'group', 'random-cell', 'random-color'].includes(state.breatheEvoMode)) breatheEvoMode = state.breatheEvoMode;
        if (['off', 'genetics', 'no-genetics'].includes(state.dlaMode)) {
            dlaMode = state.dlaMode;
            if (dlaMode !== 'off' && !preserveDlaPreferences) dlaRules.colorGenetics = dlaMode === 'genetics';
        }
        if (isLifePlaying && armedSimulation === 'breathe' && previousBreatheMode !== breatheEvoMode) {
            const cycleDuration = (2 * Math.PI) / 0.0015;
            boardState.forEach(tile => { tile.startDelay = Math.random() * cycleDuration; });
            randomBreatheSession = ['random-cell', 'random-color'].includes(breatheEvoMode)
                ? Simulations.createRandomBreatheSession(boardState, breatheEvoMode, Math.random, evolutionTuning.breathe) : null;
            breatheStartTime = performance.now();
        }
        if (islandsSession) islandsSession.activity = evolutionTuning.islands.activity;
        updateBrightnessEvoButtonUI(); updateBreatheEvoButtonUI(); updateDlaButtonUI();
        if (!isMacroLoaded && !isExecutingMacroCommand) {
            persistWorkspaceSettings(getWorkspaceSettings());
            settingsProfiles?.scheduleCapture();
        }
      }

      function saveEvolutionTuning(simulation, rules, mode) {
        if (armedSimulation !== simulation || isBreathing || isMacroLoaded || isMacroPlaying) return false;
        const next = validateEvolutionTuning({ ...evolutionTuning, [simulation]: rules });
        const modes = { brightnessEvo: ['brightness', 'contrast'], breathe: ['solo', 'group', 'random-cell', 'random-color'], dla: ['genetics', 'no-genetics'] };
        if (modes[simulation] && !modes[simulation].includes(mode)) return false;
        const currentMode = ({ brightnessEvo: brightnessEvoMode, breathe: breatheEvoMode, dla: dlaMode })[simulation];
        if (JSON.stringify(next) === JSON.stringify(evolutionTuning) && currentMode === mode) return true;
        const apply = () => {
            const state = { evolutionTuning: next,
                brightnessEvoMode: simulation === 'brightnessEvo' ? mode : brightnessEvoMode,
                breatheEvoMode: simulation === 'breathe' ? mode : breatheEvoMode,
                dlaMode: simulation === 'dla' ? mode : dlaMode };
            restoreEvolutionTuningState(state);
            window.logArtEvent('EVOLUTION_TUNING', JSON.stringify({ simulation, ...state }));
        };
        // Brightness and DLA settings stay independent of artwork history.
        if (isLifePlaying || simulation === 'brightnessEvo' || simulation === 'dla') apply();
        else performAction(apply);
        return true;
      }

      function getWorkspaceSettings() {
        const { polygonFlowPhase, pulseState, ...spiralPreferences } = spiralRules;
        const { polygonFlowPhase: gravityPhase, lineStrength, ...gravityPreferences } = gravitationalSortRules;
        const customPolyrhythmCycle = JSON.stringify(polyrhythmSlots) !== JSON.stringify(defaultPolyrhythmCycle);
        return {
            simulationPreferences: {
                cycleLayoutVersion: 1, gravityCycleVersion: GRAVITY_CYCLE_VERSION, gravityCycle: [...gravityCycle], geometricFlowCycle: [...geometricFlowCycle],
                resonanceCycle: [...resonanceCycle], circularCycle: [...vorticesEnabledModes],
                magnetAnchorLimit, wind: structuredClone(windSettings),
                geometricFlowVisible: experimentalSimulations.visible('spiral'),
                breatheVisible: experimentalSimulations.visible('breathe'),
                fibonacciVisible: experimentalSimulations.visible('fibonacci'),
                treeVisible: experimentalSimulations.visible('tree'),
                treeVariantsVisible: experimentalSimulations.visible('treeVariants'),
                treeGrowthDebug: experimentalSimulations.visible('treeGrowthDebug'),
                polyrhythmDualMode: experimentalSimulations.visible('polyrhythmCircles'),
                fibonacciColorAdvance,
                fibonacciRecursive: { ...fibonacciRecursiveSettings },
                fibonacciCornerRoundness, fibonacciBloomRotation, fibonacciSmartSources, fibonacciSourceCount,
                fibonacciCrystal: { ...fibonacciCrystalSettings },
                fibonacciMaps: structuredClone(fibonacciMapSettings),
                rememberSimulationModes: cycleMemory.enabled()
            },
            ...(Object.entries(INITIAL_CYMATICS_FREQUENCIES).every(([name,value])=>cymaticsFrequencies[name]===value)?{}:{cymaticsFrequencies:{...cymaticsFrequencies}}),
            ...(Object.entries(createCymaticsStrengths()).every(([name,value])=>cymaticsStrengths[name]===value)?{}:{cymaticsStrengths:{...cymaticsStrengths}}),
            ...(evolutionSlots.join() === DEFAULT_EVOLUTION_LAYOUT.join() ? {} : {evolutionSlots:[...evolutionSlots]}),
            ...(Object.keys(evolutionTessellationHomes).length ? {evolutionTessellationHomes:{...evolutionTessellationHomes}} : {}),
            ...(contourActionRules.sensitivity === contourRules.sensitivity && contourActionRules.lineColor === 'darkest' ? {} : { contourAction: { ...contourActionRules } }),
            startup: { ...startupSettings }, simulationInit: { ...simulationInitSettings },
            simulationTheme: getSimulationTheme(),
            simulationPlaybackTheme: SIMULATION_PLAYBACK_THEME,
            sortCycle: [...sortCycleMethods], sortStripAllMethods, simulationStripAutoplay, evolutionOrientedLayout, nudgeIntervalMs, nudgeAuto,
            ...(gameOfLifeRules.genetics === 'palette-order' ? { gameOfLifeGenetics: 'palette-order' } : {}),
            ...(gameOfLifeRules.deadColor === 'luminance' ? { gameOfLifeDeadColor: 'luminance' } : {}),
            ...(JSON.stringify(evolutionTuning) === JSON.stringify(DEFAULT_EVOLUTION_TUNING) ? {} : { evolutionTuning: structuredClone(evolutionTuning) }),
            ...(separatorCycle.join() === DEFAULT_SEPARATOR_CYCLE.join() ? {} : { separatorCycle: [...separatorCycle] }),
            smoothing: { display: isSmoothRendering, export: dom.saveSmoothImage.checked,
                bloom: isSoftBloom, bloomIntensity: softBloomIntensity },
            brush: { size: brushSize, ...(brushShape === 'circle' ? {} : { shape: brushShape }), mode: isContinuousBrushOn ? 'continuous' : isBrushModeOn ? 'paint' : 'copy', symmetry: symmetryMode },
            pulseControlPresets,
            ...(customPolyrhythmCycle || JSON.stringify(polyrhythmBlockGroups)!==JSON.stringify(DEFAULT_POLYRHYTHM_BLOCK_GROUPS)
                ? {polyrhythmBlockGroups} : {}),
            cycles: { gameOfLife: gameOfLifeCycle.map(cloneGameOfLifeRules), chiFlow: chiFlowCycle.map(cloneChiFlowRules),
                ...(customPolyrhythmCycle ? {polyrhythm:polyrhythmSlots} : {}),
                ...(JSON.stringify(pulseCycle)===JSON.stringify(defaultPulseCycle)?{}:{pulseSparks:validatePulseCycle(pulseCycle)}) },
            rules: { gravity: gravityPreferences, spiral: spiralPreferences, magnet: { ...magnetRules },
                erosion: { ...erosionRules }, dla: { ...dlaRules }, contour: { ...contourRules, lineColor:'brush' }, turing: { ...turingRules },
                ...(JSON.stringify(inkRules)===JSON.stringify(DEFAULT_INK_PREFERENCES)?{}:{ink:{...inkRules}}),
                ...(JSON.stringify(oilRules)===JSON.stringify(INITIAL_OIL_RULES)?{}:{oil:{...oilRules}}),
                ...(JSON.stringify(pulseRules)===JSON.stringify(INITIAL_PULSE_RULES)?{}:{pulseSparks:{...pulseRules}}),
                ...(JSON.stringify(networkRules)===JSON.stringify(DEFAULT_NETWORK_PREFERENCES)?{}:{network:{...networkRules}}),
                ...(JSON.stringify(treeRules)===JSON.stringify(DEFAULT_TREE_RULES)?{}:{tree:{...treeRules}}),
                ...(JSON.stringify(cymaticsRules)===JSON.stringify(INITIAL_CYMATICS_RULES)?{}:{cymatics:{...cymaticsRules}}) }
        };
      }

      function applySimulationPreferences(preferences) {
        if (preferences.gravityCycle) gravityCycle = [...preferences.gravityCycle];
        if (preferences.geometricFlowCycle) geometricFlowCycle = [...preferences.geometricFlowCycle];
        if (preferences.resonanceCycle) resonanceCycle = orderResonanceCycle(preferences.resonanceCycle);
        if (preferences.circularCycle) vorticesEnabledModes = [...preferences.circularCycle];
        if (preferences.magnetAnchorLimit !== undefined) magnetAnchorLimit = preferences.magnetAnchorLimit;
        if (preferences.wind) {
            windPainter?.stop();
            windSettings = structuredClone(preferences.wind);
        }
        if (preferences.polyrhythmDualMode !== undefined) experimentalSimulations.set('polyrhythmCircles',preferences.polyrhythmDualMode);
        if (preferences.rememberSimulationModes !== undefined) cycleMemory.setEnabled(preferences.rememberSimulationModes);
        if (preferences.fibonacciColorAdvance !== undefined) {
            fibonacciColorAdvance = preferences.fibonacciColorAdvance;
            if (fibonacciState) fibonacciState.colorAdvance = fibonacciColorAdvance;
        }
        if (preferences.fibonacciRecursive) {
            fibonacciRecursiveSettings = preferences.fibonacciRecursive;
            if (isRecursiveFibonacciMode(fibonacciState?.mode) && !isMacroPlaying && !isExecutingMacroCommand) {
                applyRecursiveSpiralSettings(fibonacciState, fibonacciRecursiveSettings);
            }
        }
        if (preferences.fibonacciCornerRoundness !== undefined) {
            fibonacciCornerRoundness = preferences.fibonacciCornerRoundness;
            if (fibonacciState?.mode === 'corners' && !isMacroPlaying && !isExecutingMacroCommand) {
                setCornerRoundness(fibonacciState, fibonacciCornerRoundness);
            }
        }
        fibonacciSmartSources = preferences.fibonacciSmartSources ?? true;
        fibonacciSourceCount = preferences.fibonacciSourceCount ?? 2;
        if (fibonacciState?.mode === 'golden-waves' && !isMacroPlaying && !isExecutingMacroCommand) applyFibonacciPreferences(fibonacciState);
        if (preferences.fibonacciBloomRotation !== undefined) {
            fibonacciBloomRotation = preferences.fibonacciBloomRotation;
            if (fibonacciState?.mode === 'bloom' && !isMacroPlaying && !isExecutingMacroCommand) {
                setBloomRotation(fibonacciState, fibonacciBloomRotation);
            }
        }
        if (preferences.fibonacciCrystal) {
            fibonacciCrystalSettings = restorePatternGrowthPreference(preferences.fibonacciCrystal, DEFAULT_CRYSTAL_PREFERENCES);
            if (fibonacciState?.mode === 'crystal') fibonacciState.crystalSettings = fibonacciCrystalSettings;
        }
        if (preferences.fibonacciMaps) {
            for (const [mode, settings] of Object.entries(preferences.fibonacciMaps)) {
                fibonacciMapSettings[mode] = restorePatternGrowthPreference(settings, DEFAULT_MAP_PREFERENCES[mode]);
            }
            if (fibonacciState?.map && Object.hasOwn(preferences.fibonacciMaps, fibonacciState.mode)) {
                fibonacciState.map = { ...fibonacciState.map, settings: fibonacciMapSettings[fibonacciState.mode] };
            }
        }
        for (const [id, visible] of [['spiral', preferences.geometricFlowVisible], ['breathe', preferences.breatheVisible], ['fibonacci', preferences.fibonacciVisible], ['tree', preferences.treeVisible??true], ['treeVariants', preferences.treeVariantsVisible??false], ['treeGrowthDebug', preferences.treeGrowthDebug??false]]) {
            if (visible === undefined) continue;
            experimentalSimulations.set(id, visible);
            if (!visible) disarmHiddenExperiment(id);
        }
        refreshExperimentalSimulationControls?.();
        updateWindButtonUI();
      }

      // Applies preferences only. No board, palette, sort, history or macro state is restored.
      function applyWorkspacePreferences(settings, { startup = false } = {}) {
        evolutionOrientedLayout = settings.evolutionOrientedLayout ?? false;
        document.getElementById('evolutionOrientedLayoutToggle').checked = evolutionOrientedLayout;
        updateEvolutionOrientedLayout();
        sortStripAllMethods = settings.sortStripAllMethods ?? false;
        document.getElementById('sortStripAllMethodsToggle').checked = sortStripAllMethods;
        simulationStripAutoplay = settings.simulationStripAutoplay ?? false;
        document.getElementById('simulationStripAutoplayToggle').checked = simulationStripAutoplay;
        if (settings.simulationPreferences) applySimulationPreferences(settings.simulationPreferences);
        const layout = validateEvolutionSlots(settings.evolutionSlots);
        evolutionSlots = experimentalSimulations.visible('polyrhythmCircles') ? placePolyrhythmCircles(layout) : layout;
        evolutionTessellationHomes = settings.evolutionTessellationHomes ?? {};
        if (settings.evolutionTessellationHomes && !experimentalSimulations.visible('patternsCombined')) restoreSeparatePatternSlots();
        evolutionDrawer?.applyLayout();
        if (settings.gameOfLifeGenetics === 'palette-order') gameOfLifeRules.genetics = 'palette-order';
        else delete gameOfLifeRules.genetics;
        if (settings.gameOfLifeDeadColor === 'luminance') gameOfLifeRules.deadColor = 'luminance';
        else delete gameOfLifeRules.deadColor;
        evolutionTuning = validateEvolutionTuning(settings.evolutionTuning);
        if (islandsSession) islandsSession.activity = evolutionTuning.islands.activity;
        if (settings.simulationTheme) applySimulationTheme(settings.simulationTheme);
        separatorCycle = normalizeSeparatorCycle(settings.separatorCycle) ?? [...DEFAULT_SEPARATOR_CYCLE];
        gravitationalSortRules = { ...settings.rules.gravity };
        if (vorticesModeFor('gravitationalSort', gravitationalSortRules.direction)) gravitationalSortRules.direction = 'up';
        spiralRules = { ...settings.rules.spiral };
        if (vorticesModeFor('spiral', spiralRules.method)) spiralRules = { ...C.defaultSpiralRules };
        restorePolygonFlowPhase(spiralRules);
        magnetRules = { ...settings.rules.magnet };
        erosionRules = { ...settings.rules.erosion };
        dlaRules = { ...settings.rules.dla };
        contourRules = { ...settings.rules.contour };
        contourActionRules = validateContourActionRules(settings.contourAction ?? {sensitivity:contourRules.sensitivity,lineColor:['darkest','lightest'].includes(contourRules.lineColor)?contourRules.lineColor:'darkest'});
        contourRules.lineColor='brush';
        if(startup){contourRules.growth={...INITIAL_CRACKS_GROWTH,...(contourRules.growth?.area?{area:contourRules.growth.area}:{})};}
        turingRules = { ...settings.rules.turing };
        inkRules=validateInkRules(settings.rules.ink ?? DEFAULT_INK_PREFERENCES);
        oilRules=validateOilRules(settings.rules.oil);
        polyrhythmSlots=settings.cycles.polyrhythm??defaultPolyrhythmCycle;
        polyrhythmBlockGroups=resolvePolyrhythmBlockGroups(settings,polyrhythmSlots);
        selectPolyrhythmSlot(enabledPolyrhythmCycle()[0]);
        networkRules=validateNetworkRules(settings.rules.network??DEFAULT_NETWORK_PREFERENCES);
        const importedPulseRules = validatePulsePreferences(settings.rules.pulseSparks);
        const legacyDefault = !settings.cycles.pulseSparks && pulsePresetForRules(importedPulseRules) === 'rendezvous';
        pulseControlPresets = settings.pulseControlPresets ?? createPulseControlPresets(importedPulseRules);
        pulseCycle = settings.cycles.pulseSparks ?? createPulseCycle(legacyDefault ? INITIAL_PULSE_RULES : importedPulseRules);
        const {squareImpact, ...pulsePreferences} = importedPulseRules;
        pulseRules = {...pulsePreferences,...pulseCycle.slots[pulseCycle.index],offsetMode:'accumulate'};
        pulseRulesFromArtwork = false;
        modals?.refreshPulsePreferences();
        const previousTreeMode=getTreeRules().mode??'classic';
        treeRules=validateTreePreferences(settings.rules.tree??DEFAULT_TREE_RULES);
        // Profile/settings imports also respect the human visibility choice.
        // Explicit artwork and recipe snapshots restore their modes separately.
        if(armedSimulation==='tree'&&!isMacroPlaying&&!isExecutingMacroCommand){
            const importedMode=treeRules.mode??'classic';
            const mode=treeCycleModes(experimentalSimulations.visible('treeVariants')).includes(importedMode)?importedMode:DEFAULT_TREE_CYCLE_MODE;
            treeRules=selectTreePreferencesMode(treeRules,mode);
            if(previousTreeMode!==mode)treeState=createTreeState(n,treeState?.random);
        }
        const activeMap = armedSimulation === 'cymatics' ? getCymaticsRules().resonanceVersion : undefined;
        cymaticsRules=validateCymaticsRules(settings.rules.cymatics??INITIAL_CYMATICS_RULES);
        if(settings.rules.cymatics===undefined){
            cymaticsFrequencies=createCymaticsFrequencies(undefined,settings.cymaticsFrequencies);
            cymaticsRules={...cymaticsRules,frequency:cymaticsFrequencies.interference};
        }else cymaticsFrequencies=rememberCymaticsFrequency(settings.cymaticsFrequencies,cymaticsRules);
        if(settings.rules.cymatics===undefined){
            cymaticsStrengths=createCymaticsStrengths(undefined,settings.cymaticsStrengths);
            cymaticsRules={...cymaticsRules,strength:cymaticsStrengths.interference};
        }else cymaticsStrengths=rememberCymaticsStrength(settings.cymaticsStrengths,cymaticsRules);
        if(typeof updateCymaticsButtonUI==='function')updateCymaticsButtonUI();
    if(typeof updateInkButtonUI==='function')updateInkButtonUI();
    if(typeof updateNetworkButtonUI==='function')updateNetworkButtonUI();
    if(typeof updatePulseButtonUI==='function')updatePulseButtonUI();
    if(typeof updateTreeButtonUI==='function')updateTreeButtonUI();
    if (typeof updateFibonacciButtonUI === 'function') updateFibonacciButtonUI();
        if (activeEvolutionControl() === 'gravitationalSort') gsMode = gravitationalSortRules.direction;
        if (activeEvolutionControl() === 'spiral') spiralMode = spiralRules.method;
        if (armedSimulation === 'magnet') magnetMode = magnetRules.method;
        if (armedSimulation === 'dla') dlaMode = dlaRules.colorGenetics ? 'genetics' : 'no-genetics';
        updateGravitationalSortButtonUI(); updateSpiralButtonUI();
        updateMagnetButtonUI(); updateDlaButtonUI(); updateErosionButtonUI();
        isSmoothRendering = settings.smoothing.display;
        const savedBloom = resolveSavedBloom(settings.smoothing);
        isSoftBloom = savedBloom.enabled;
        softBloomIntensity = savedBloom.intensity;
        softBloom?.setIntensity(softBloomIntensity);
        softBloom?.setEnabled(isSoftBloom);
        document.getElementById('softBloomToggle').checked = isSoftBloom;
        document.getElementById('softBloomIntensity').value = softBloomIntensity;
        document.getElementById('softBloomIntensity').disabled = !isSoftBloom;
        document.getElementById('softBloomIntensityValue').value = softBloomIntensity + '%';
        dom.saveSmoothImage.checked = settings.smoothing.export;
        document.getElementById('smoothRenderingToggle').checked = isSmoothRendering;
        if (!startup) brushSize = settings.brush.size;
        brushShape = settings.brush.shape || 'circle';
        // On app opening, Startup owns the brush and symmetry. Profile changes
        // during a session still restore the profile's current working choices.
        const brush = startup ? settings.startup : settings.brush;
        const brushMode = startup ? brush.brushMode : brush.mode;
        setBrushMode(brushMode !== 'copy', brushMode === 'continuous');
        symmetryMode = brush.symmetry;
        updateSymmetryUI();
        renderToScreen(null);
      }

      function captureProfileSettings() {
        return { settings: getWorkspaceSettings(), identity: {
            gameOfLife: { index: ['personal', 'shuffle', 'coral'].indexOf(gameOfLifeMode),
                sources: [...gameOfLifeSources], yoursRules: cloneGameOfLifeRules(personalGameOfLifeRules) },
            chiFlow: { index: ['personal', 'ripples', 'nova'].indexOf(chiFlowMode),
                sources: [...chiFlowSources], yoursRules: cloneChiFlowRules(personalChiFlowRules) }
        } };
      }

      function importWorkspaceSettings(settings, identity = null, options = {}) {
        // The file has been fully validated before any state or preferences change.
        if (isMacroPlaying) throw new Error('Cannot import settings during macro playback');
        cycleMemoryAfterReplay = false;
        settings = migrateEvolutionSelections(settings, {
            gameOfLife: identity?.gameOfLife.index ?? ['personal','shuffle','coral'].indexOf(gameOfLifeMode),
            chiFlow: identity?.chiFlow.index ?? ['personal','ripples','nova'].indexOf(chiFlowMode)
        });
        pauseLife();
        startupSettings = { ...settings.startup };
        document.getElementById('openingChoiceToggle').checked = startupSettings.skipOpeningChoice !== true;
        simulationInitSettings = { ...settings.simulationInit };
        sortCycleMethods = [...settings.sortCycle];
        // The live device preference survives opening a profile's saved snapshot.
        if (!options.startup || !savedNudgeSettings) {
            setNudgePreferences({
                intervalMs: settings.nudgeIntervalMs,
                auto: settings.nudgeAuto ?? (Boolean(options.startup) && settings.nudgeIntervalMs === DEFAULT_NUDGE_INTERVAL)
            });
        }
        // Set the shared mode before recording the imported cycle snapshot.
        if (settings.gameOfLifeGenetics === 'palette-order') gameOfLifeRules.genetics = 'palette-order';
        else delete gameOfLifeRules.genetics;
        if (settings.gameOfLifeDeadColor === 'luminance') gameOfLifeRules.deadColor = 'luminance';
        else delete gameOfLifeRules.deadColor;
        const sources = (slots, presets) => slots.map((rules, i) =>
            Object.entries(presets).find(([, preset]) => JSON.stringify(preset) === JSON.stringify(rules))?.[0] || 'custom-' + i);
        setGameOfLifeCycle(settings.cycles.gameOfLife, identity?.gameOfLife.index ?? ['personal', 'shuffle', 'coral'].indexOf(gameOfLifeMode),
            identity?.gameOfLife.sources ?? sources(settings.cycles.gameOfLife, C.GAME_OF_LIFE_PRESETS),
            identity?.gameOfLife.yoursRules ?? settings.cycles.gameOfLife[0]);
        setChiFlowCycle(settings.cycles.chiFlow, identity?.chiFlow.index ?? ['personal', 'ripples', 'nova'].indexOf(chiFlowMode),
            identity?.chiFlow.sources ?? sources(settings.cycles.chiFlow, C.CHI_FLOW_PRESETS),
            identity?.chiFlow.yoursRules ?? settings.cycles.chiFlow[0]);
        applyWorkspacePreferences(settings, options);
        cycleMemory.clear();
        refreshCycleIcons();
        const storedStartup = persistStartup(startupSettings);
        const storedInit = persistSimInit(simulationInitSettings);
        const storedSort = persistSortCycle(sortCycleMethods);
        const storedWorkspace = persistWorkspaceSettings(settings);
        const storedSmooth = persistSmoothRendering(settings.smoothing.display);
        modals.refreshLocalizedModalText();
        luminanceAnchorPreference?.sync();
        updateBrushAnchorIndicator();
        modals.refreshTechnicianSettings();
        return storedStartup && storedInit && storedSort && storedWorkspace && storedSmooth;
      }

      async function handleSaveSettings() {
        const button = document.getElementById('btnSaveSettings');
        button.disabled = true;
        try {
            const file = new File([serializeProfileFile(captureProfileSettings())],
                getSanitizedFileName('txt').replace(/\.txt$/, '_settings.txt'), { type: 'text/plain' });
            const shareData = { files: [file], title: getText('saveModal_settings') };
            if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
                try { await navigator.share(shareData); }
                catch (err) { if (err.name === 'AbortError') return; triggerDownload(file); }
            } else triggerDownload(file);
            modals.closeModal();
        } catch (error) {
            console.error('Settings export failed:', error);
            modals.showSaveStatus('settings_save_error', true);
        } finally { button.disabled = false; }
      }

      async function handleSaveProject() {
          const stateString = JSON.stringify(getCurrentState(), null, 2);
          const blob = new Blob([stateString], { type: 'application/json' });
          const fileName = getSanitizedFileName('json');
          const projectFile = new File([blob], fileName, { type: 'application/json' });
          const isMobile = navigator.share && navigator.canShare;
          if (isMobile) { try { await navigator.share({ files: [projectFile], title: 'My Idea' }); } catch (err) { if (err.name !== 'AbortError') console.error('Share API error:', err); } } 
          else { const link = document.createElement('a'); link.href = URL.createObjectURL(projectFile); link.download = fileName; link.click(); URL.revokeObjectURL(link.href); }
          modals.closeModal();
      }

      function handleLoadProject() { 
        // Keep the save panel behind the file picker until the file type is known.
        setTimeout(() => { dom.projectFileInput.click(); }, 50); 
    }  
    
    // --- פונקציה לעדכון התצוגה של כפתור הפלטה למאקרו ---
function updateMacroPaletteButtonUI(paletteIndex) {
    if (!dom.btnChangeInitPalette) return;
    
    const pal = C.PALETTES[paletteIndex];
    if (!pal) return;

    let iconHtml = pal.iconHTML ? pal.iconHTML : pal.emoji;
    
    // מוודאים שהאייקון (במידה וזה SVG) יותאם לגודל קטן של כפתור
    const styleFix = `<style>.macro-palette-btn svg { width: 14px !important; height: 14px !important; }</style>`;
    
    dom.btnChangeInitPalette.innerHTML = `
        ${styleFix}
        <div style="display: flex; align-items: center; justify-content: center; gap: 6px;">
            <span style="display: flex; align-items: center; justify-content: center; font-size: 14px;">
                ${iconHtml}
            </span>
            <span>${getPaletteDisplayName(pal)}</span>
        </div>
    `;
}


      function onProjectFileSelected(event) {
        const file = event.target.files[0]; if (!file) return;
        if (typeof macroEnding !== 'undefined' && macroEnding?.active()) stopMacro();


        // -- ניתוב חכם: טיפול בקבצי מאקרו (.txt) --
    if (file.name.endsWith('.txt')) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const text = e.target.result;
            if (isWorkspaceSettingsText(text)) {
                try {
                    const { settings, identity } = readProfileFile(text);
                    const stored = importWorkspaceSettings(settings, identity);
                    modals.closeModalSlowly(() => showSettingsImportTransition(dom.board,
                        getText('settings_aligned'), stored ? '' : getText('settings_session_only')));
                } catch (error) {
                    console.error('Settings import failed:', error);
                    dom.saveModal.classList.add('modal-visible');
                    modals.showSaveStatus('settings_load_error', true);
                }
                return;
            }
            modals.closeModal();
            let parsedQueue;
            try {
                parsedQueue = parseMacroText(text);
            } catch (error) {
                console.error('Failed to parse macro history:', error);
                alert('Invalid macro file format.');
                return;
            }
            
     

            if (parsedQueue.length > 0) {
                // Validate first, then cancel all work belonging to the old file.
                // Its pending timer must not advance the replacement queue, and
                // its wave fronts must never paint on the replacement board.
                if (isMacroLoaded || isMacroPlaying) stopMacro();
                macroQueue = parsedQueue;
                macroPaletteContext.reset();
                if (typeof windMode !== 'undefined' && windMode) setWindMode(false);
                settingsProfiles?.beginReplay();
                replayBrightnessPreferences={rules:{...evolutionTuning.brightnessEvo},mode:brightnessEvoMode};
                isMacroLoaded = true;
                updateBrushWindSelector();
                currentMacroStep = 0;
                pendingMacroPalette = null; // איפוס בחירה קודמת בטעינת קובץ חדש
                isSelectingMacroPalette = false;
                

                // --- תוספת: איתור הפלטה הראשונית של המאקרו ועדכון הכפתור ---
                const initAction = macroQueue.find(a => a.eventName === 'INIT_STATE');
                if (initAction) {
                    try {
                        const initState = JSON.parse(initAction.details);
                        updateMacroPaletteButtonUI(initState.pal);
                    } catch(e) { console.error("Could not parse INIT_STATE for palette button", e); }
                }
                // -------------------------------------------------------------

                // עצירת סימולציה קיימת והדלקת המאקרו מיד
                if (isLifePlaying) pauseLife();
                dom.macroOverlay.classList.add('active'); // מציג את הרקע הכהה ואת הכפתור
                dom.macroOverlay.classList.remove('running'); // מוודא שהכפתור שלנו גלוי
                dom.boardOverlay.style.opacity = '0.9'; // מחשיך את הגריד ל-90%

            } else {
                
                alert("Invalid macro file format.");
            }
        };
        reader.readAsText(file);
        event.target.value = null;
        return;
    }


    // -- טיפול בקבצי מצב רגילים (.json) --
        const reader = new FileReader();
        reader.onload = function(e) {
          modals.closeModal();
          try {
            const state = JSON.parse(e.target.result);
            if (state.n && state.tiles && typeof state.activePaletteIndex !== 'undefined') { animateBoardTransition(() => { applyState(state); history = []; future = []; updateUndoRedoButtons(); }); } 
            else { alert(getText('error_invalidFile')); }
          } catch (error) { console.error("Failed to load or parse project file:", error); alert(getText('error_readFile')); }
        };
        reader.readAsText(file);
        event.target.value = null;
      }
      
      function hideLongPressDisplay() {
          clearTimeout(longPressTimer);
          dom.longPressOverlay.classList.remove('visible');
          dom.longPressDisplay.classList.remove('visible');
          setTimeout(() => { dom.longPressDisplay.innerHTML = ''; }, 250);
      }
      
      function canInitializeEvolutionBoard() {
        return !isLifePlaying && !isMacroLoaded && !isMacroPlaying && !isExecutingMacroCommand;
      }

      function resolveOpeningEvolutionPalette(index) {
        const eligibleIndexes = C.PALETTE_GROUPS
            .filter(group => group.id === 'extended' || group.id === 'continuous')
            .flatMap(group => group.indexes);
        if (eligibleIndexes.includes(index) || eligibleIndexes.length === 0) return index;
        return eligibleIndexes[Math.floor(Math.random() * eligibleIndexes.length)];
      }

      function initializeEvolutionBoard(options = {}) {
        if (!canInitializeEvolutionBoard()) return;
        if (!isSimModeActive) toggleSimMode({ immediate: options.immediate });
        return prepareBoardForSimMode(options);
      }

      function initializeTutorialBoard() {
        finishBrushGesture();
        if (windMode) setWindMode(false);
        if (!isSimModeActive) toggleSimMode({ immediate: true });
        else resetArmedState();

        const demoPalette = C.PALETTES.findIndex(entry => entry.originalName === 'Golden Midnight Extended');
        if (demoPalette >= 0) activePaletteIndex = demoPalette;
        currentSortMethod = 'luminance';
        n = 249;
        separatorPx = 0;
        selectedRelativeSeparator = 0;
        separatorBeforeRelative = { width: 0, snapshot: false };
        separatorIsSnapshot = false;
        initializeBoardAndCanvas(true);
        const colors = palette();
        const reversed = sortCataloguePalette(C.PALETTES[activePaletteIndex], 'reversed');
        const ranks = tutorialGravityRanks(n, reversed, colors);
        boardState.forEach((tile, index) => {
            tile.k = tile.v = ranks[index];
        });

        brushSize = 3;
        brushShape = 'circle';
        symmetryMode = 'off';
        isRainbowModeActive = false;
        selectedColorIndex = colors.length - 1;
        selectedColor = colors[selectedColorIndex];
        setBrushMode(true, true);
        updateSymmetryUI();
        updatePaletteHeader();
        updateSortButtonUI();
        updateColorPickerButtonUI();
        updateGlowEffect();
        applySeparator();

        history = [];
        future = [];
        artRecipeLog = [];
        historyRecipeCursor = 0;
        nextHistoryActionId = 1;
        hasPerformedInitialAutofill = true;
        updateUndoRedoButtons();
        logCurrentStateAsInit();
      }

      function brushHoldColorIndex(colors) {
        return luminanceAnchorPreference.enabled()
            ? firstLuminanceIndex(colors, C.PALETTES[activePaletteIndex].originalColors)
            : 0;
      }

      function prepareBoardForSimMode({
        randomize = false, immediate = false, boardSize = simulationInitSettings.boardSize,
        useBrushAnchor = false, fromOpeningChoice = false
      } = {}) {
        const prepare = () => {
            if (!canInitializeEvolutionBoard()) return;
            finishBrushGesture();
            windPainter?.stop();
            performAction(() => {
                if (fromOpeningChoice) {
                    activePaletteIndex = resolveOpeningEvolutionPalette(activePaletteIndex);
                    updatePaletteHeader();
                }
                if (n !== boardSize) _performResize(boardSize);
                separatorPx = 0; selectedRelativeSeparator = 0; separatorIsSnapshot = false;
                applySeparator();
                if (randomize) fillRandom({ animate: false });
                else goDark();
                // A new board starts a new fracture run, even at the same size.
                cracksState = null;
                if (polyrhythmState) { polyrhythmState.phase=0; delete polyrhythmState.paletteTurn; }
                cymaticsState = null; inkState = null; oilState = null; networkState = null; pulseState = null; treeState = null;
                const currentPalette = palette();
                const colorChoice = randomize ? 'first' : simulationInitSettings.brushColor || 'last';
                const firstColorIndex = useBrushAnchor ? brushHoldColorIndex(currentPalette) : 0;
                selectedColorIndex = colorChoice === 'rainbow' ? -1 : colorChoice === 'first' ? firstColorIndex : colorChoice === 'lightest'
                    ? currentPalette.indexOf(sortColorsArray(currentPalette, 'luminance').at(-1)) : currentPalette.length - 1;
                selectedColor = selectedColorIndex >= 0 ? currentPalette[selectedColorIndex] : null;

                brushSize = simulationInitSettings.brushSize;




                isRainbowModeActive = colorChoice === 'rainbow';
                symmetryMode = simulationInitSettings.symmetry || symmetryMode;
                updateSymmetryUI();
                updateColorPickerButtonUI();
                updateGlowEffect();

                // Start the recipe with the exact board and brush that are now visible.
                artRecipeLog = [];
                historyRecipeCursor = 0;
                logCurrentStateAsInit();
            });
        };
        return immediate ? prepare() : animateBoardTransition(prepare);
      }


function handlePointerDownCtrl(e) {
        if (isBreathing) return;
        clearTimeout(longPressTimer);
        const btn = e.currentTarget;
        if (btn === dom.btnSave || btn === dom.btnPlayPauseLife) return;
        longPressTimer = setTimeout(() => {
            wasLongPress = true;

            if (btn.id === 'btnInvert') { modals.openAdvancedColorMappingModal(); return; }
            if (btn.id === 'btnRandom') { performAction(shuffleExistingColors); return; }


        }, C.LONG_PRESS_SHOW_MS);
      }


      
      function handleCtrlClick(e, actionFn) {
        if (isBreathing && e.currentTarget.id !== 'btnPlayPauseLife') return;
        if (wasLongPress) { wasLongPress = false; return; }
        actionFn();
      }

      function isRightMouseClick(event) {
        // Some browsers expose contextmenu as a MouseEvent without pointerType.
        return event.button === 2 && (event.pointerType
          ? event.pointerType === 'mouse'
          : matchMedia('(any-pointer: fine)').matches);
      }

      function handleColorPickerClick(reverse = false) {
        const p = palette();
        const step = reverse ? 1 : -1;
        let nextIndex = (selectedColorIndex + step + p.length) % p.length;
        if (isRainbowModeActive) nextIndex = 0;
        if (reverse && (isRainbowModeActive || selectedColorIndex < 0)) nextIndex = p.length - 1;

        isRainbowModeActive = false;
        selectedColorIndex = nextIndex;
        selectedColor = p[nextIndex];

        updateGlowEffect();
        updateColorPickerButtonUI();
      }
      function setTextContent() {
        dom.splashText.textContent = getText('splashTitle');
        dom.fileNameLabel.textContent = getText('saveModal_feelsLike');
        dom.fileNameInput.placeholder = getText('saveModal_defaultFilename');
        dom.btnModalClose.title = getText('saveModal_close');
        dom.btnSaveImage.title = getText('saveModal_saveImage');
        const imageOptions = document.querySelector('#saveImageOptions summary');
        imageOptions.title = getText('save_image_options');
        imageOptions.setAttribute('aria-label', imageOptions.title);
        dom.saveSmoothImage.parentElement.title = getText('save_smooth_note');
        dom.saveGlowImage.parentElement.title = getText('save_glow_note');
        const settingsButton = document.getElementById('btnSaveSettings');
        settingsButton.title = getText('saveModal_saveSettings');
        settingsButton.setAttribute('aria-label', settingsButton.title);
        dom.btnSaveProjectIdea.title = getText('saveModal_saveIdea');
        dom.btnLoadProjectIdea.title = getText('saveModal_loadIdea');
        for (const [button, key] of [[dom.btnResetLogger, 'saveModal_resetLogger'], [dom.btnSaveLogger, 'saveModal_saveLogger']]) {
            button.title = getText(key);
            button.setAttribute('aria-label', getText(key));
        }
        dom.resizeModalTitle.textContent = getText('resizeModal_title');
        dom.resizeModalPrompt.textContent = getText('resizeModal_prompt');
        dom.btnConfirmResize.textContent = getText('resizeModal_confirm');
        dom.helpModalTitle.textContent = getText('help_title');
        document.querySelectorAll('[data-debug-text]').forEach(element => {
            element.textContent = getText(element.dataset.debugText);
        });
        for (const [attribute, target] of [['data-i18n-title', 'title'], ['data-i18n-alt', 'alt']]) {
            document.querySelectorAll(`[${attribute}]`).forEach(element => {
                element.setAttribute(target, getText(element.getAttribute(attribute)));
            });
        }
        document.querySelectorAll('#sortCycleOptions option[data-position]').forEach(option => {
            option.textContent = `${getText('sort_position')} ${option.dataset.position}`;
        });
        dom.technicianDialog.dir = getCurrentLang() === 'he' ? 'rtl' : 'ltr';
        document.getElementById('sortCycleDialog').dir = getCurrentLang() === 'he' ? 'rtl' : 'ltr';
        dom.paletteModalTitle.textContent = getText('paletteModal_title');
        document.getElementById('helpTabs').setAttribute('aria-label', getText('help_topics'));
        dom.gsSettingsTitle.textContent = getText('gs_modal_title');
        dom.btnGsSettingsCancel.textContent = getText('gs_modal_cancel');
        dom.btnGsSettingsSave.textContent = getText('gs_modal_save_close');
        dom.btnInvert.title = getText('tooltip_invert'); 
        dom.btnRandom.title = getText('tooltip_random');
        updateColorPickerButtonUI();
        dom.btnCycleSort.title = getText('tooltip_sort_cycle');
        dom.btnPlayPauseLife.title = getText('tooltip_play_pause');
        dom.btnStepForward.title = getText('tooltip_single_step');
        dom.btnToggleSimMode.title = getText('tooltip_switch_sim_mode');
        updateSymmetryUI();
        dom.btnRedo.title = getText('tooltip_redo'); 
        dom.btnUndo.title = getText('tooltip_undo');
        updateEvolutionOrientedLayout();
        dom.btnSpecialReset.title = getText('tooltip_specialReset');
        dom.btnResetBoard.title = getText('tooltip_resetBoard');
        dom.btnResetBoard.setAttribute('aria-label', getText('tooltip_resetBoard'));
        updateResizeButtonUI();
        dom.btnSave.title = getText('tooltip_save');
        updateBreatheEvoButtonUI();
        dom.btnTutorial.title = getText('help_choice_title');
        dom.btnTutorial.setAttribute('aria-label', getText('help_choice_title'));
        document.getElementById('btnEvolutionHelp').title = getText('evolution_layout_help');
        document.getElementById('btnEvolutionHelp').setAttribute('aria-label', getText('evolution_layout_help'));
        updateGameOfLifeButtonUI();
        updateChiFlowButtonUI();
        dom.btnBrightnessEvo.title = getText('tooltip_brightnessEvo');
        updateCymaticsButtonUI();
        dom.btnGravitationalSort.title = getText('tooltip_gravitationalSort'); 
        updateErosionButtonUI();
        dom.btnDla.title = getText('tooltip_dla'); 
        updateContourButtonUI();
dom.btnSpiral.title = getText('tooltip_spiral');
dom.btnTuring.title = getText('tooltip_turing');
updateInkButtonUI();
updatePulseButtonUI();
if(dom.btnNetwork){dom.btnNetwork.title=getText('help_network');dom.btnNetwork.setAttribute('aria-label',dom.btnNetwork.title);}
updateFibonacciButtonUI();
dom.btnLangToggle.textContent = getCurrentLang().toUpperCase();
        dom.btnBrushMode.title = getBrushModeTitle();

        document.querySelectorAll('.ctrl:not(#btnWind, #btnGameOfLife, #btnContour)').forEach(btn => {
            if (btn.title) btn.setAttribute('aria-label', btn.title);
        });

        updateSpiralButtonUI();
      }

      function updateAllUIText() {
        updateSeparatorButtonUI();
        C.PALETTES.forEach(p => {
            if (!p.originalName) p.originalName = p.name; 
            const key = Object.keys(translations).find(k => translations[k].en === p.originalName);
            p.name = key ? getText(key) : p.originalName;
        });
        const helpModalInnerContainer = document.getElementById('helpModalInnerContainer');
        if (helpModalInnerContainer) {
            if (getCurrentLang() === 'he') {
                helpModalInnerContainer.classList.add('rtl-mode');
            } else {
                helpModalInnerContainer.classList.remove('rtl-mode');
            }
        }
        setTextContent();
        modals?.refreshLocalizedModalText();
        updatePolyrhythmButtonUI();
        refreshEvolutionPreviewLabels();
        updatePaletteHeader();
        if (dom.helpModal.classList.contains('modal-visible')) {
            modals.populateHelpModal();
        }
        if (dom.paletteModal.classList.contains('modal-visible')) {
            modals.populatePaletteModal();
        }
      }

      function toggleLanguage() {
        const availableLangs = getAvailableLangs();
        const currentLang = getCurrentLang();
        const currentIndex = availableLangs.indexOf(currentLang);
        const nextIndex = (currentIndex + 1) % availableLangs.length;
        setCurrentLang(availableLangs[nextIndex]);
      }
      
      function updateEvolutionOrientedLayout() {
          dom.controlsContainer.toggleAttribute('data-evolution-oriented-layout', evolutionOrientedLayout);
          dom.btnDark.title = getText('tooltip_dark') + (evolutionOrientedLayout && isSimModeActive
              ? ' · ' + getText('evolution_layout_return') : '');
      }

      // Presentation only: reuse the real controls and their existing actions.
      function updateSimulationUtilityControl() {
          const showSeparators = isSimModeActive && dom.controlsContainer.classList.contains('sim-separator-control');
          dom.btnGap.classList.toggle('control-hidden', isSimModeActive && !showSeparators);
          dom.btnContoursAction.classList.toggle('control-hidden', showSeparators);
          dom.btnSymmetry.classList.toggle('control-hidden', false);
      }

      function swapSimulationUtilityControl() {
          if (!isSimModeActive) return;
          dom.controlsContainer.classList.toggle('sim-separator-control');
          updateSimulationUtilityControl();
      }

      function toggleSimMode({ immediate = false } = {}) {
        if (isLifePlaying) return;
        const apply = () => {
            // Playback may start while the panel transition is pending.
            if (isLifePlaying) { dom.controlsContainer.style.opacity = '1'; return; }
            isSimModeActive = !isSimModeActive;
            dom.controlsContainer.classList.toggle('sim-mode-active', isSimModeActive);
            if (isSimModeActive) {
                pauseLife();
                resetArmedState();
            } else {
                if (windMode) setWindMode(false);
                pauseLife();
                resetArmedState();
            }
            

const controlsToHide = [ dom.btnBrushMode, dom.btnResetBoard, dom.btnTutorial, dom.btnSpecialReset ];
            controlsToHide.forEach(btn => btn.classList.toggle('control-hidden', isSimModeActive));
            updateSimulationUtilityControl();
            updateEvolutionOrientedLayout();

            dom.btnPlayPauseLife.classList.toggle('control-hidden', !isSimModeActive);
            dom.btnToggleSimMode.classList.toggle('active', isSimModeActive);
            if (dom.controlsContainer.hasAttribute('data-tall-evolution-drawer')) updateLayout();
            dom.controlsContainer.style.opacity = '1';
        };
        if (immediate) apply();
        else {
            dom.controlsContainer.style.opacity = '0';
            setTimeout(apply, 500);
        }
      }
      
      function resetArmedState() {
        tutorialChiFlowElectric = false;
        if(typeof cycleMemory!=='undefined'&&cycleMemory.active())rememberCurrentCycle();
        armedSimulation = null;
        updateNudgeButtonUI();
        dlaState = null;
turingState = null; turingHistoryPreview = null; polyrhythmState = null; inkState = null; oilState = null; networkState = null; pulseState = null; treeState = null; fibonacciState = null;

const simButtons = [dom.btnGameOfLife, dom.btnBrightnessEvo, dom.btnShowBreatheMenu, dom.btnIslands, dom.btnCymatics, dom.btnPolyrhythm, dom.btnPolyrhythmCircles, dom.btnInk, dom.btnColorVortices, dom.btnPulseSparks, dom.btnNetwork, dom.btnTree, dom.btnFibonacci, dom.btnGravitationalSort, dom.btnErosion, dom.btnDla, dom.btnContour, dom.btnSandpile, dom.btnTuring, dom.btnSpiral, dom.btnMagnetModes, dom.btnNudgeBrighter, dom.btnNudgeDarker].filter(Boolean);


        simButtons.forEach(btn => btn.classList.remove('simulation-active'));
        dom.btnPolyrhythm?.setAttribute('aria-pressed','false');
        dom.btnPlayPauseLife.disabled = true;
        dom.btnStepForward.disabled = true;
    brightnessEvoMode = 'off';
    updateBrightnessEvoButtonUI();
 updateDlaButtonUI();
   dlaMode = 'off';
    updateDlaButtonUI();
    updateErosionButtonUI();
    breatheEvoMode = 'off';
    updateBreatheEvoButtonUI();
spiralMode = 'off';
    updateSpiralButtonUI();
magnetMode = 'off';
    if (typeof updateMagnetButtonUI === 'function') updateMagnetButtonUI();

gsMode = 'off';
    updateGravitationalSortButtonUI();
    if (typeof updateContourButtonUI === 'function') updateContourButtonUI();
    if(typeof updateCymaticsButtonUI==='function')updateCymaticsButtonUI();
    if(typeof updateInkButtonUI==='function')updateInkButtonUI();
    if(typeof updateNetworkButtonUI==='function')updateNetworkButtonUI();
    if(typeof updatePulseButtonUI==='function')updatePulseButtonUI();
    if(typeof updateTreeButtonUI==='function')updateTreeButtonUI();
    if (typeof updateFibonacciButtonUI === 'function') updateFibonacciButtonUI();
    if(typeof cycleMemory!=='undefined'&&cycleMemory.active())refreshCycleIcons();
    showContourBrushAnchor = false;
    updateBrushAnchorIndicator();
      }

      function resetWasLongPress() {
        wasLongPress = false;
      }

      function getTileIndexFromCoords(x, y) {
        if (!canvas) return -1;
        const rect = canvas.getBoundingClientRect();
        const canvasX = x - rect.left;
        const canvasY = y - rect.top;
        const renderedGap = getRenderedSeparatorWidth();
        const totalGapSize = (n - 1) * renderedGap;
        const tileSize = (canvas.clientWidth - totalGapSize) / n;
        const effectiveTileSize = tileSize + renderedGap;
        const col = Math.floor(canvasX / effectiveTileSize);
        const row = Math.floor(canvasY / effectiveTileSize);
        const xInTile = canvasX % effectiveTileSize;
        const yInTile = canvasY % effectiveTileSize;
        if (xInTile > tileSize || yInTile > tileSize) return -1; 
        if (row >= 0 && row < n && col >= 0 && col < n) return row * n + col;
        return -1;
      }
      

function applyActionToTiles(indices, actionFn) {
        if (pointerState.id !== null && !pointerState.liveCheckpoint && isLifePlaying && simulationStartState &&
            indices.some(index => boardState[index])) {
            recordLiveInputCheckpoint();
            pointerState.liveCheckpoint = true;
        }
        let changed = false;
        const now = performance.now();
        indices.forEach(idx => {
            if (boardState[idx]) {
                const oldK = boardState[idx].k;
                const oldGold = boardState[idx].isGold;
                
                actionFn(boardState[idx]); // The modification happens here

                // --- START: BUG FIX ---
                // If the action function changed the color index (k),
                // we must also update the float value (v) to match it.
                if (boardState[idx].k !== oldK) {
                    boardState[idx].v = boardState[idx].k;
                }
                // --- END: BUG FIX ---

                if (boardState[idx].k !== oldK || boardState[idx].isGold !== oldGold) {
                    boardState[idx].prevK = oldK;
                    boardState[idx].animStart = now;
                    changed = true;
                }
                // Record every brush target, even when its color already matches.
                // A random simulation can leave a different color here on replay.
                pointerState.changes?.set(idx, { i: idx, k: boardState[idx].k,
                    ...(boardState[idx].isGold ? { isGold: true } : {}) });
            }
        });
        if (changed) startAnimationLoop();
      }

function handleDragPaint(targetIndex) {
    if (targetIndex === -1 || targetIndex === pointerState.lastPaintedIndex) return;
    pointerState.lastPaintedIndex = targetIndex;

    const targetIndices = getBrushTargetIndices(targetIndex);

    if (isRainbowModeActive) {
        applyActionToTiles(targetIndices, tile => {
            tile.isGold = false;
            tile.k = Math.floor(Math.random() * paletteLen());
        });
    } else if (selectedColorIndex !== -1) {
        applyActionToTiles(targetIndices, tile => {
            tile.isGold = false;
            tile.k = selectedColorIndex;
        });
    } else if (pointerState.dragSourceIndex !== null) {
        const sourceK = boardState[pointerState.dragSourceIndex].k;
        applyActionToTiles(targetIndices, tile => {
            tile.isGold = false;
            tile.k = sourceK;
        });
    }
}

// Stream a Bresenham segment to the existing brush; the shared endpoint is skipped.
function paintBrushLine(fromIndex, toIndex) {
    let x = fromIndex % n;
    let y = Math.floor(fromIndex / n);
    const targetX = toIndex % n;
    const targetY = Math.floor(toIndex / n);
    const dx = Math.abs(targetX - x);
    const dy = -Math.abs(targetY - y);
    const stepX = x < targetX ? 1 : -1;
    const stepY = y < targetY ? 1 : -1;
    let error = dx + dy;
    while (x !== targetX || y !== targetY) {
        const twiceError = 2 * error;
        if (twiceError >= dy) { error += dy; x += stepX; }
        if (twiceError <= dx) { error += dx; y += stepY; }
        handleDragPaint(y * n + x);
    }
}

function handleContinuousDrag(targetIndex, e) {
    if (targetIndex === -1) {
        const rect = canvas.getBoundingClientRect();
        // Separators inside the canvas do not break a line; leaving the canvas does.
        if (e.clientX < rect.left || e.clientX >= rect.right || e.clientY < rect.top || e.clientY >= rect.bottom) {
            pointerState.lineAnchorIndex = -1;
        }
        return;
    }
    if (pointerState.lineAnchorIndex === -1) {
        if (selectedColorIndex === -1 && pointerState.dragSourceIndex === null) pointerState.dragSourceIndex = targetIndex;
        handleDragPaint(targetIndex);
    } else {
        paintBrushLine(pointerState.lineAnchorIndex, targetIndex);
    }
    pointerState.lineAnchorIndex = targetIndex;
    pointerState.lineRestartPending = false;
}

const BRUSH_WIND_SELECTOR_KEY = 'colorGridBrushWindSlotSelector';
let brushWindSelector;
let brushWindExperiment = true;
let windMode = false, windPainter = null, windBefore = null, windSettingsUI = null;
let windBatch = null, windBatchSerial = 0;
let windReplay = null, replayWindBatch = null;
const replayWindClocks = new Map();
const windRecordingEpoch = Date.now().toString(36);
const nextWindBatchId = () => `wind-${windRecordingEpoch}-${++windBatchSerial}`;
let windSettings = loadWindSettings();
function recordLiveWindWave(wave, config, startsGesture) {
    if (!windBatch) windBatch = { id: nextWindBatchId(), time: wave.time };
    const record = recordWindWave(wave, config, windBatch.id, Math.max(0, wave.time - windBatch.time));
    if (startsGesture && record.settings.mode === 'paint' && armedSimulation === 'fibonacci' &&
        addVoronoiSeed(getFibonacciState(), record.index)) record.voronoiSeed = true;
    window.logArtEvent('WIND_WAVE', JSON.stringify(record));
}
function commitWindPainting(reason = 'complete') {
    if (!windBefore) return;
    const before = windBefore; windBefore = null;
    if (windBatch) {
        window.logArtEvent('WIND_END', JSON.stringify({ windVersion: 1, batch: windBatch.id,
            elapsed: Math.max(0, performance.now() - windBatch.time), reason }));
        windBatch = null;
    }
    // During playback the live-input checkpoint already opened this segment.
    // A later simulation boundary closes it as one history entry.
    if (!isLifePlaying || !simulationStartState) pushHistory({ before, after: getCurrentState({ forHistory: true }) });
    hasPerformedInitialAutofill = true;
}
function setWindMode(enabled) {
    if (enabled === windMode || (enabled && (isMacroLoaded || isMacroPlaying || isExecutingMacroCommand || pointerState.id !== null))) return;
    if (enabled) {
        windSettings = selectWindMode(windSettings, getWindEntryMode());
        if(typeof cycleMemory!=='undefined')cycleMemory.enterCycle('wind');
        saveWindSettings(windSettings);
    } else {
        if (windSettingsUI?.dialog.open) windSettingsUI.dialog.close();
        windPainter?.stop();
        if (windPointerId !== null && canvas.hasPointerCapture(windPointerId)) canvas.releasePointerCapture(windPointerId);
        windPointerId = null;
    }
    if(!enabled&&windMode&&typeof cycleMemory!=='undefined')cycleMemory.remember('wind',windSettings.mode);
    const restoreToolFocus = !enabled && brushWindExperiment && document.activeElement === dom.btnWind;
    windMode = enabled;
    dom.btnSymmetry.disabled = enabled;
    document.body.classList.toggle('wind-mode', enabled);
    updateColorPickerButtonUI();
    if (restoreToolFocus) brushWindSelector.focus({ preventScroll: true });
}
function getWindEntryMode() {
    return (typeof cycleMemory !== 'undefined' ? cycleMemory.entry('wind') : undefined) ?? DEFAULT_WIND_SETTINGS.mode;
}
function cycleWindEffect() {
    if (!windMode) { setWindMode(true); return; }
    const next = nextWindEffect(windSettings.mode);
    if (!brushWindExperiment && next === DEFAULT_WIND_SETTINGS.mode) {
        setWindMode(false);
        if(typeof cycleMemory!=='undefined')cycleMemory.finishCycle('wind');
        updateWindButtonUI();
        return;
    }
    windPainter?.stop();
    windSettings = selectWindMode(windSettings, next);
    saveWindSettings(windSettings);
    updateColorPickerButtonUI();
}
let windPointerId = null;
function updateBrushWindSelector() {
    if (!brushWindSelector) return;
    brushWindSelector.disabled = isMacroLoaded || isMacroPlaying;
    brushWindSelector.setAttribute('aria-checked', String(windMode));
    brushWindSelector.setAttribute('aria-label', getText('wind_tool'));
    brushWindSelector.title = getText(windMode ? 'activate_brush_tool' : 'activate_wind_tool');
}

function initializeWindMode() {
    brushWindSelector = document.getElementById('brushWindSelector');
    const experimentToggle = document.getElementById('brushWindSelectorToggle');
    const showSelector = () => {
        dom.controlsContainer.toggleAttribute('data-brush-wind-selector', brushWindExperiment);
        brushWindSelector.hidden = !brushWindExperiment;
        updateWindButtonUI();
    };
    try { brushWindExperiment = localStorage.getItem(BRUSH_WIND_SELECTOR_KEY) !== 'false'; } catch {}
    experimentToggle.checked = brushWindExperiment;
    showSelector();
    experimentToggle.addEventListener('change', () => {
        setWindMode(false);
        brushWindExperiment = experimentToggle.checked;
        try { localStorage.setItem(BRUSH_WIND_SELECTOR_KEY, String(brushWindExperiment)); } catch {}
        showSelector();
    });
    brushWindSelector.addEventListener('click', () => {
        if (brushWindExperiment && isSimModeActive && !brushWindSelector.disabled) setWindMode(!windMode);
    });
    onLanguageChange(updateBrushWindSelector);
    // Commit the current ripple batch before other controls edit/replace the board.
    // No event is prevented and no control is disabled by Wind.
    const finishPainting = () => {
        finishBrushGesture();
        if (windMode) windPainter.stop();
    };
    for (const type of ['pointerdown', 'click']) dom.controlsContainer.addEventListener(type, finishPainting, true);
    dom.controlsContainer.addEventListener('keydown', event => {
        if (['Enter', ' '].includes(event.key) || event.altKey) finishPainting();
    }, true);
    document.addEventListener('keydown', event => {
        if (!windMode || event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
        if (dom.paletteModal.classList.contains('modal-visible')) {
            event.preventDefault(); event.stopPropagation(); dom.btnPaletteModalClose.click();
            dom.btnPalette.focus({ preventScroll: true }); return;
        }
        if (document.querySelector('.modal-visible')) return;
        event.preventDefault(); event.stopPropagation(); setWindMode(false);
    }, true);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { finishBrushGesture(); if (windMode) setWindMode(false); } });
    window.addEventListener('blur', () => { finishBrushGesture(); if (windMode) setWindMode(false); });
    windSettingsUI = createWindSettingsDialog({ getText, getLang: getCurrentLang, onLanguageChange,
        getSettings: () => windSettings, onSave: settings => { windSettings = settings; saveWindSettings(settings); updateColorPickerButtonUI(); },
        onOpen: () => windPainter.stop(), trigger: dom.btnWind });
    windPainter = createWindPainter({
        settings: () => windSettings,
        context: index => ({
            n, paletteLength: paletteLen(),
            base: selectedColorIndex >= 0 ? selectedColorIndex : boardState[index]?.k || 0,
            paintKey: `${activePaletteIndex}:${currentSortMethod}:${selectedColorIndex}`
        }),
        onStart: () => {
            windBefore = getCurrentState({ forHistory: true });
            if (isLifePlaying && simulationStartState) {
                recordLiveInputCheckpoint(windBefore, 'wind');
                liveWindSegmentStart = windBefore;
                simulationHasBrushInput = true;
            }
        },
        onWave: recordLiveWindWave,
        paint: (index, rank, wave) => applyWindCell(boardState, index, rank, wave, performance.now()),
        onFrame: startAnimationLoop,
        onCommit: commitWindPainting
    });
}

const pointerState = { id: null, downIndex: -1, downX: 0, downY: 0, longPressTimer: null, suppressClick: false, isDragging: false, dragSourceIndex: null, lastPaintedIndex: -1, lineAnchorIndex: -1, lineRestartPending: false, beforeState: null, changes: null, pausedMotion: false, motionStarted: false, liveCheckpoint: false };

// Reuse the recorded brush boundary for live Wind, so Undo/Redo keeps the
// generations before the input and replay resumes at the same generation.
function recordLiveInputCheckpoint(boundary, tool = 'brush', { preserveFibonacciArtwork = false } = {}) {
    const checkpoint = {
        version: 1, simulation: armedSimulation, generation: currentGenerationCount,
        elapsed: armedSimulation === 'breathe' ? Math.max(0, performance.now() - breatheStartTime) : 0,
        ...(tool === 'wind' ? { tool } : {})
    };
    // Wind advances by wall time. A recording can paint a ring on a different
    // generation during replay, so retain the exact artwork at this boundary.
    window.logArtEvent('BRUSH_CHECKPOINT', JSON.stringify(preserveFibonacciArtwork ? {
        ...checkpoint, windArtwork: {
            board: recordIslandsBoard(boundary.tiles), fibonacci: boundary.fibonacciState
        }
    } : checkpoint));
    checkpointLiveSimulation(boundary);
    window.logArtEvent('BRUSH_CONTINUE', JSON.stringify(checkpoint));
}

// Share one snapshot across the adjacent history segments without pausing.
function checkpointLiveSimulation(boundary) {
    if (!isLifePlaying || !simulationStartState) return;
    boundary ??= getCurrentState({ forHistory: true });
    // Even a visually stable run owns its PLAY and elapsed generations. Keep
    // that lead-in outside the stroke so Undo never leaves an orphan GEN wait.
    pushHistory({ before: simulationStartState, after: boundary });
    simulationStartState = boundary;
    liveWindSegmentStart = null;
    simulationHasBrushInput = false;
}

function resumeBrushCheckpoint(record) {
    if (isLifePlaying) return;
    if (armedSimulation !== record.simulation) throw Error('Brush checkpoint simulation mismatch');
    simulationStartState = getCurrentState({ forHistory: true });
    simulationHasBrushInput = false;
    currentGenerationCount = record.generation;
    isLifePlaying = true;
    setSimulationRunning(true);updateTreeGrowthDebug();
    dom.iconPlay.style.display = 'none';
    dom.iconPause.style.display = 'block';
    dom.btnStepForward.disabled = true;
    [dom.btnGameOfLife, dom.btnBrightnessEvo, dom.btnShowBreatheMenu, dom.btnIslands, dom.btnCymatics, dom.btnPolyrhythm, dom.btnPolyrhythmCircles, dom.btnInk, dom.btnColorVortices, dom.btnPulseSparks, dom.btnNetwork, dom.btnTree, dom.btnFibonacci,
        dom.btnGravitationalSort, dom.btnErosion, dom.btnDla, dom.btnContour, dom.btnSandpile,
        dom.btnTuring, dom.btnSpiral, dom.btnMagnetModes, dom.btnNudgeBrighter, dom.btnNudgeDarker]
        .filter(Boolean).forEach(button => { button.disabled = armedSimulation === 'breathe'
            ? button !== dom.btnShowBreatheMenu : button === dom.btnShowBreatheMenu; });
    updateUndoRedoButtons();
    if (armedSimulation === 'breathe') {
        breatheStartTime = performance.now() - record.elapsed;
        startAnimationLoop();
    } else {
        animationFrameId = requestAnimationFrame(gameLoop);
    }
}

// Only brush targets enter this map. Simulation generations are never diffed
// against a pointer-down snapshot or serialized as part of a brush sample.
function flushLiveBrushChanges() {
    if (pointerState.changes?.size && armedSimulation === 'contour' && contourMode === 'cracks') {
        cracksState = queueCracksGrowth({ n, currentBoardState: boardState, currentPalette: palette(), originalPalette:C.PALETTES[activePaletteIndex].originalColors, cracksBrush:getCracksBrush(), contourRules: { ...contourRules, lineColor:'brush', material: getCracksMaterial(), growth:getCracksGrowth() } },
            cracksState, pointerState.changes.values());
    }
    if(pointerState.changes?.size&&armedSimulation==='tree')treeState=queueTreeGrowth({n,currentBoardState:boardState,currentPalette:palette()},treeState,pointerState.changes.values(),getTreeRules(),getTreeBrush());
    if (!pointerState.changes?.size) return;
    if (isLifePlaying && simulationStartState) simulationHasBrushInput = true;
    if (pointerState.pausedMotion && !pointerState.motionStarted) {
        window.logArtEvent('BRUSH_START', '{"version":1}');
        pointerState.motionStarted = true;
    }
    const changes = [...pointerState.changes.values()];
    if (armedSimulation === 'fibonacci') seedFibonacciMap(getFibonacciState(), changes);
    window.logArtEvent('DRAW_STROKE', JSON.stringify(changes));
    pointerState.changes.clear();
    if (armedSimulation === 'dla' && dlaState) syncDlaCrystalState();
}

function finishBrushGesture() {
    if (pointerState.id === null) return;
    onPointerUp({ type: 'pointercancel', pointerId: pointerState.id,
        clientX: pointerState.downX, clientY: pointerState.downY });
}

function onPointerDown(e) {
    if (typeof macroEnding !== 'undefined' && macroEnding?.active()) { stopMacro(); return; }
    clearPaletteColorTransition(dom.board);
    if (windMode) {
        if (e.button !== 0 || e.isPrimary === false) return;
        const index = getTileIndexFromCoords(e.clientX, e.clientY);
        if (windPainter.down(e.pointerId, index)) { windPointerId = e.pointerId; e.target.setPointerCapture(e.pointerId); e.preventDefault(); }
        return;
    }

    if (isMacroPlaying) {
        animateBoardTransition(() => {
            if (isMacroPlaying) toggleMacroFullScreen();
        });
        return;
    }
    // -----------------------------------------------------------
    
    if (isBreathing || isMacroLoaded || e.button !== 0 || e.isPrimary === false || pointerState.id !== null) return;

    const index = getTileIndexFromCoords(e.clientX, e.clientY);
    if (index === -1) return;
    if (!isLifePlaying && polyrhythmPaletteFrameVisible) renderToScreen(null);
    e.target.setPointerCapture(e.pointerId);
    Object.assign(pointerState, { id: e.pointerId, downIndex: index, downX: e.clientX, downY: e.clientY, suppressClick: false, isDragging: false, dragSourceIndex: null, lastPaintedIndex: -1, lineAnchorIndex: -1, lineRestartPending: false,
        beforeState: isLifePlaying && simulationStartState ? null : getCurrentState({ forHistory: true }),
        changes: new Map(), pausedMotion: !isLifePlaying, motionStarted: false, liveCheckpoint: false });
    pointerState.longPressTimer = isLifePlaying ? null : setTimeout(() => {
        // Holding selected ink must not cancel a slow drawing gesture.
        if (pointerState.isDragging || selectedColor || isRainbowModeActive) return;
        pointerState.suppressClick = true;
        modals.openColorPickerModal(index);
    }, C.LONG_PRESS_SHOW_MS);
    if (!isBrushModeOn) { pointerState.dragSourceIndex = index; }
}

function onPointerMove(e) {
    if (windMode) { windPainter.move(e.pointerId, getTileIndexFromCoords(e.clientX, e.clientY)); return; }
    if (pointerState.id !== e.pointerId) return;
    const currentIndex = getTileIndexFromCoords(e.clientX, e.clientY);
    if (!pointerState.isDragging) {
        const dist = Math.hypot(e.clientX - pointerState.downX, e.clientY - pointerState.downY);
        if (dist >= 8) {
            clearTimeout(pointerState.longPressTimer);
            pointerState.longPressTimer = null;
            pointerState.isDragging = true;
            pointerState.suppressClick = true;
            if (isBrushModeOn && !(isContinuousBrushOn && pointerState.lineRestartPending)) {
                if (selectedColorIndex === -1) { pointerState.dragSourceIndex = pointerState.downIndex; }
                handleDragPaint(pointerState.downIndex);
                if (isContinuousBrushOn) pointerState.lineAnchorIndex = pointerState.downIndex;
            }
        }
    }
    if (pointerState.isDragging && isBrushModeOn) {
        if (isContinuousBrushOn) handleContinuousDrag(currentIndex, e);
        else handleDragPaint(currentIndex);
    }
    flushLiveBrushChanges();
}

function onPointerUp(e) {
    if (windMode) { windPainter.up(e.pointerId); if (windPointerId === e.pointerId) windPointerId = null; return; }
    if (pointerState.id !== e.pointerId) return;
    clearTimeout(pointerState.longPressTimer);
    const upIndex = getTileIndexFromCoords(e.clientX, e.clientY);
    const isCancelled = e.type === 'pointercancel' || e.type === 'lostpointercapture';
    if (isCancelled) pointerState.suppressClick = true;
    if (isContinuousBrushOn && !isCancelled && !pointerState.isDragging && !pointerState.suppressClick) {
        // A fast gesture may deliver its first displaced position only at pointerup.
        onPointerMove(e);
    }

    if (pointerState.isDragging) {
        if (isContinuousBrushOn && !isCancelled) handleContinuousDrag(upIndex, e);
        if (!isCancelled && !isBrushModeOn && pointerState.dragSourceIndex !== null && upIndex !== -1) {
            const sourceData = { ...boardState[pointerState.dragSourceIndex] };
            const targetIndices = getBrushTargetIndices(upIndex);
            applyActionToTiles(targetIndices, tile => {
                tile.k = sourceData.k;
                tile.isGold = sourceData.isGold;
            });
        }
    } else if (!pointerState.suppressClick && upIndex !== -1) {
        const targetIndices = getBrushTargetIndices(upIndex);

        if (isRainbowModeActive) {
            applyActionToTiles(targetIndices, tile => {
                tile.isGold = false;
                tile.k = Math.floor(Math.random() * paletteLen());
            });
        } else if (selectedColorIndex !== -1) {
            applyActionToTiles(targetIndices, tile => {
                tile.isGold = false;
                tile.k = selectedColorIndex;
            });
        } else {
            applyActionToTiles(targetIndices, tile => {
                if (!tile.isGold) {
                    tile.k = (tile.k + 1) % paletteLen();
                } else {
                    tile.isGold = false;
                }
            });
        }
    }
    flushLiveBrushChanges();
    // A running segment starts at the latest brush checkpoint; Pause commits it.
    // A standalone brush stroke still creates exactly one Undo entry.
    if (pointerState.beforeState) {
        const afterState = getCurrentState({ forHistory: true });
        if (pointerState.motionStarted || !areStatesEqual(pointerState.beforeState, afterState)) {
            if (pointerState.motionStarted) window.logArtEvent('BRUSH_END', '{"version":1}');
            pushHistory({ before: pointerState.beforeState, after: afterState });
            hasPerformedInitialAutofill = true;
        }
    } else {
        hasPerformedInitialAutofill = true;
    }
    const pointerId = pointerState.id;
    Object.assign(pointerState, { id: null, downIndex: -1, isDragging: false, dragSourceIndex: null,
        lastPaintedIndex: -1, lineAnchorIndex: -1, lineRestartPending: false, beforeState: null,
        changes: null, pausedMotion: false, motionStarted: false, liveCheckpoint: false });
    if (canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
}

function updateLayout() {
    const shell = dom.appShell;
    const container = shell.parentElement;
    const zoom = interfaceZoom / 100;
    if (interfaceZoom === 100 || isMacroFullscreen) {
        container.removeAttribute('data-ui-zoom');
        container.style.removeProperty('--ui-zoom');
        shell.style.maxWidth = '';
    } else {
        container.dataset.uiZoom = String(interfaceZoom);
        container.style.setProperty('--ui-zoom', zoom);
        shell.style.maxWidth = `${720 / Math.min(1, zoom)}px`;
    }
    
    // --- תוספת: חישוב מיוחד למסך מלא ---
    if (typeof isMacroFullscreen !== 'undefined' && isMacroFullscreen) {
        const maxSize = Math.min(window.innerWidth, window.innerHeight);
        const isMobile = window.innerWidth < 768; // זיהוי מובייל לפי רוחב מסך
        const scaleFactor = isMobile ? 0.95 : 0.65; // 95% למובייל, 65% לדסקטופ
        const newWidth = maxSize * scaleFactor;
        shell.style.width = `${newWidth}px`;
    }


    // --- מצב רגיל ---
    else if (interfaceZoom !== 100 || (isSimModeActive && window.innerWidth < 768 &&
        dom.controlsContainer.hasAttribute('data-tall-evolution-drawer'))) {
        const padding = window.getComputedStyle(container);
        const top = parseFloat(padding.paddingTop) || 0;
        const sides = (parseFloat(padding.paddingLeft) || 0) + (parseFloat(padding.paddingRight) || 0);
        // offsetHeight is in layout pixels; apply zoom explicitly. Older Chrome
        // reports unscaled bounding rectangles, reserving the original height.
        const controlsHeight = dom.controlsContainer.offsetHeight * zoom;
        const controlsGap = (parseFloat(window.getComputedStyle(dom.controlsContainer).marginTop) || 0) * zoom;
        const availableHeight = window.innerHeight - controlsHeight - Math.max(top * 2, top + controlsGap);
        const availableWidth = window.innerWidth < 768 ? container.clientWidth - sides : window.innerWidth * .85;
        shell.style.width = `${Math.max(1, Math.min(720 / Math.min(1, zoom), availableWidth, availableHeight))}px`;
    }
    else if (window.innerWidth < 768) { 
        shell.style.width = ''; 
    } else {
      const controlsHeight = dom.controlsContainer.offsetHeight;
      const viewportHeight = window.innerHeight;
      // מונעים קריסה אם ה-parentElement לא החזיר ערך
      const topMargin = parseInt(window.getComputedStyle(shell.parentElement).paddingTop, 10) || 0; 
      const availableHeight = viewportHeight - controlsHeight - (topMargin * 2);
      const newWidth = Math.min(720, window.innerWidth * 0.85, availableHeight);
      shell.style.width = `${newWidth}px`;
    }

    if (!canvas) return;
    setTimeout(() => {
        const oldSeparator = separatorPx;
        fitCurrentSeparator();
        if (separatorPx !== oldSeparator && !isMacroLoaded && !isMacroPlaying && !isExecutingMacroCommand) window.logArtEvent('SEPARATOR_CHANGE', separatorPx);
        renderToScreen(null);
    }, 50);
  }      



  function createRainbowIconSVG(currentPalette, isForButton = false) {
    const p = currentPalette || palette();
    let rectsHTML = '';
    
    const gridSize = 3;
    // הקטנו מעט את הריבועים והוספנו רווח כדי ליצור פסיפס עדין ולא גוש צבע
    const rectSize = 6; 
    const gap = 2;  
    const offset = 2; // שוליים פנימיים שנותנים לאייקון "לנשום"
    
    for (let row = 0; row < gridSize; row++) {
        for (let col = 0; col < gridSize; col++) {
            const colorIndex = Math.floor((row * gridSize + col) * (p.length / (gridSize * gridSize)));
            const color = p[colorIndex] || '#FFD700';
            
            // חישוב מיקום עם התחשבות ברווח בין הריבועים
            const x = offset + (col * (rectSize + gap));
            const y = offset + (row * (rectSize + gap));
            
            rectsHTML += `<rect x="${x}" y="${y}" width="${rectSize}" height="${rectSize}" fill="${color}" rx="1.5"/>`;
        }
    }
    
    const styling = isForButton 
        ? 'width: var(--icon-size); height: var(--icon-size);' 
        : 'width: 100%; height: 100%;';

    // התיקון: אם זה נועד לכפתור בלוח הבקרה, נחתוך את הפסיפס לצורה של עיגול!
    const innerContent = isForButton
        ? `<defs><clipPath id="circle-clip"><circle cx="12" cy="12" r="11"/></clipPath></defs>
           <g clip-path="url(#circle-clip)">${rectsHTML}</g>`
        : rectsHTML;

    return `<svg viewBox="0 0 24 24" fill="none" stroke="none" style="${styling}">
        ${innerContent}
    </svg>`;
}


    function updateGlowEffect() {
        if (!dom.board) return;
        if (isRainbowModeActive) {
            updateRainbowFrame(dom.board, palette());
            dom.board.classList.add('glowing-border-rainbow'); dom.board.classList.remove('glowing-border');
        }
        else if (selectedColor) { dom.root.style.setProperty('--glow-color', selectedColor); dom.board.classList.add('glowing-border'); dom.board.classList.remove('glowing-border-rainbow'); } 
        else { dom.board.classList.remove('glowing-border', 'glowing-border-rainbow'); }
    }

function updateWindButtonUI() {
        updateBrushWindSelector();
        dom.btnWind.classList.toggle('wind-active', windMode);
        if (brushWindExperiment) dom.btnWind.removeAttribute('aria-pressed');
        else dom.btnWind.setAttribute('aria-pressed', String(windMode));
        dom.btnWind.setAttribute('aria-keyshortcuts', 'Alt+ArrowUp');
        dom.btnWind.replaceChildren(createWindModeIcon(windMode ? windSettings.mode : getWindEntryMode()));
        dom.btnWind.dataset.windMode = windMode ? windSettings.mode : 'off';
        const title = getText('tooltip_wind_cycle');
        dom.btnWind.title = title;
        dom.btnWind.setAttribute('aria-label', `${title} — ${getText(windMode ? 'wind_mode_' + windSettings.mode : 'erosion_off')}`);
}

    function brushAnchorColorIndex(colors) {
        const originalColors = C.PALETTES[activePaletteIndex].originalColors;
        if (armedSimulation === 'magnet') return Math.max(0, magnetAnchorIndex(colors, magnetRules, originalColors));
        if (armedSimulation === 'gameOfLife') return Simulations.gameOfLifeDeadIndex(colors, gameOfLifeRules, originalColors);
        if (armedSimulation === 'contour' && contourMode === 'contours') {
            return Simulations.contourLineIndex(colors, contourRules, originalColors);
        }
        if (!armedSimulation && showContourBrushAnchor) {
            return Simulations.contourLineIndex(colors, contourActionRules, originalColors);
        }
        return 0;
    }

    function updateBrushAnchorIndicator() {
        const icon = dom.btnColorPicker.querySelector('.brush-color-icon');
        let matches = false;
        if (icon && selectedColor && !isRainbowModeActive) {
            const colors = palette();
            const anchorIndex = brushAnchorColorIndex(colors);
            matches = selectedColorIndex === anchorIndex && selectedColor === colors[anchorIndex];
        }
        icon?.toggleAttribute('data-anchor-match', matches);
        const title = getText('tooltip_colorPicker');
        dom.btnColorPicker.title = matches ? `${title} · ${getText('brush_anchor_match')}` : title;
        dom.btnColorPicker.setAttribute('aria-label', dom.btnColorPicker.title);
    }

    function updateColorPickerButtonUI() {
        clearTimeout(colorBrushFeedbackTimer);
        colorBrushFeedbackTimer = null;
        dom.btnColorPicker.classList.remove('palette-brush-size-feedback');
        const brushKey=JSON.stringify(getCracksBrush());
        if(!isMacroPlaying&&!isExecutingMacroCommand&&brushKey!==lastCracksBrushKey&&armedSimulation==='contour'&&contourMode==='cracks'){
            cracksState=prepareCracksResume({n,currentBoardState:boardState,currentPalette:palette(),contourRules:{...contourRules,lineColor:'brush',material:getCracksMaterial(),growth:getCracksGrowth()},cracksBrush:getCracksBrush()},cracksState);
            recordLiveSimulationRules('contour');
        }
        lastCracksBrushKey=brushKey;
        const treeBrushKey=JSON.stringify(getTreeBrush());
        if(!isMacroPlaying&&!isExecutingMacroCommand&&armedSimulation==='tree'&&treeBrushKey!==lastTreeBrushKey)recordLiveSimulationRules('tree');
        lastTreeBrushKey=treeBrushKey;
        updateWindButtonUI();
        if (isRainbowModeActive) {
            dom.btnColorPicker.innerHTML = createRainbowIconSVG(null, true);
            updateBrushAnchorIndicator();
            return;
        }

        dom.btnColorPicker.innerHTML = originalColorPickerIconHTML;
        updateBrushAnchorIndicator();
        if (!selectedColor) return;

        const icon = dom.btnColorPicker.querySelector('.brush-color-icon');
        const swatch = icon.querySelector('.brush-color-swatch');
        const contrastAgainstBlack = (getRelativeLuminance(selectedColor) + 0.05) / 0.05;
        const needsOutline = contrastAgainstBlack < 3;
        icon.dataset.colorState = needsOutline ? 'dark' : 'color';
        swatch.style.fill = selectedColor;
        swatch.style.stroke = needsOutline ? 'none' : selectedColor;
        if (needsOutline) swatch.setAttribute('r', '7.2');
    }
    

    function navigateColorPages(isNext) {
        const totalPages = Math.ceil(C.PALETTES[activePaletteIndex].colors.length / C.COLORS_PER_PAGE);
        if (totalPages <= 1) return;
        if (isNext) {
            colorPickerPage = (colorPickerPage + 1) % totalPages;
        } else {
            colorPickerPage = (colorPickerPage - 1 + totalPages) % totalPages;
        }
    }

function getTilesInRadius(centerIndex, size) {
    return getBrushTiles(centerIndex, n, size, brushShape);
}

function addSymmetricIndices(indices, index) {
    if (index === -1) return;
    indices.add(index);
    if (symmetryMode === 'off') return;
    const row = Math.floor(index / n);
    const col = index % n;
    const reflectedRow = n - 1 - row;
    const reflectedCol = n - 1 - col;
    const reflectBoth = symmetryMode === 'mandala' || symmetryMode === 'kaleidoscope';
    if (symmetryMode === 'horizontal' || reflectBoth) indices.add(row * n + reflectedCol);
    if (symmetryMode === 'vertical' || reflectBoth) indices.add(reflectedRow * n + col);
    if (reflectBoth) indices.add(reflectedRow * n + reflectedCol);
    if (symmetryMode === 'kaleidoscope') {
        // Preserve target order for Rainbow and for the recorded brush packet.
        indices.add(col * n + row);
        indices.add(reflectedCol * n + row);
        indices.add(col * n + reflectedRow);
        indices.add(reflectedCol * n + reflectedRow);
    }
}

function getSymmetricIndices(index) {
    const indices = new Set();
    addSymmetricIndices(indices, index);
    return Array.from(indices);
}

function getBrushTargetIndices(index) {
    const indices = new Set();
    for (const baseIndex of getTilesInRadius(index, brushSize)) addSymmetricIndices(indices, baseIndex);
    return Array.from(indices);
}
      
      function updateSymmetryButtonUI() {
          const parts = {
              top: dom.btnSymmetry.querySelector('.part.top'), bottom: dom.btnSymmetry.querySelector('.part.bottom'),
              left: dom.btnSymmetry.querySelector('.part.left'), right: dom.btnSymmetry.querySelector('.part.right'),
              centerDot: dom.btnSymmetry.querySelector('.part.center-dot'),
          };
          const activeColor = C.GOLD, inactiveColor = 'transparent';
          parts.top.style.stroke = inactiveColor; parts.bottom.style.stroke = inactiveColor;
          parts.left.style.stroke = inactiveColor; parts.right.style.stroke = inactiveColor;
          parts.centerDot.style.fill = inactiveColor;
          if (symmetryMode === 'vertical') { parts.top.style.stroke = activeColor; parts.bottom.style.stroke = activeColor; } 
          else if (symmetryMode === 'horizontal') { parts.left.style.stroke = activeColor; parts.right.style.stroke = activeColor; } 
          else if (symmetryMode === 'mandala') { parts.top.style.stroke = activeColor; parts.bottom.style.stroke = activeColor; parts.left.style.stroke = activeColor; parts.right.style.stroke = activeColor; } 
          else if (symmetryMode === 'kaleidoscope') { parts.top.style.stroke = activeColor; parts.bottom.style.stroke = activeColor; parts.left.style.stroke = activeColor; parts.right.style.stroke = activeColor; parts.centerDot.style.fill = activeColor; }
          let titleKey;
          switch (symmetryMode) {
              case 'vertical': titleKey = 'symmetry_vertical'; break;
              case 'horizontal': titleKey = 'symmetry_horizontal'; break;
              case 'mandala': titleKey = 'symmetry_mandala'; break;
              case 'kaleidoscope': titleKey = 'symmetry_kaleidoscope'; break;
              default: titleKey = 'symmetry_off';
          }
          dom.btnSymmetry.setAttribute('aria-label', getText(titleKey));
          dom.btnSymmetry.title = getText('tooltip_symmetry');

      }
    

  
      function updateSymmetryUI() { updateSymmetryButtonUI(); }
      
function updateBrightnessEvoButtonUI() {
    const displayMode=(typeof cycleMemory!=='undefined'&&armedSimulation!=='brightnessEvo'?cycleMemory.entry('brightnessEvo'):undefined)??brightnessEvoMode;
    dom.btnBrightnessEvo.classList.remove('mode-brightness', 'mode-contrast', 'simulation-active');

    if (displayMode === 'brightness') {
        dom.btnBrightnessEvo.classList.add('mode-brightness');
        // נוסיף גם את הקלאס שמדגיש שהסימולציה "חמושה"
        if (armedSimulation === 'brightnessEvo') {
             dom.btnBrightnessEvo.classList.add('simulation-active');
        }
    } else if (displayMode === 'contrast') {
        dom.btnBrightnessEvo.classList.add('mode-contrast');
        if (armedSimulation === 'brightnessEvo') {
             dom.btnBrightnessEvo.classList.add('simulation-active');
        }
    }
}


// Game of Life keeps the personal rules separate from its two preset shortcuts.
function cloneGameOfLifeRules(rules) {
    return { survival: [...rules.survival], birth: [...rules.birth] };
}

function getGameOfLifeRecordingRules() {
    return { ...cloneGameOfLifeRules(gameOfLifeRules),
        ...(gameOfLifeRules.genetics === 'palette-order' ? { genetics: 'palette-order' } : {}),
        ...(gameOfLifeRules.deadColor === 'luminance' ? { deadColor: 'luminance' } : {}), cycleMode: gameOfLifeMode,
        personalRules: cloneGameOfLifeRules(personalGameOfLifeRules), cycleSlots: gameOfLifeCycle.map(cloneGameOfLifeRules), cycleSources: [...gameOfLifeSources] };
}

function updateGameOfLifeButtonUI() {
    const active = armedSimulation === 'gameOfLife';
    const remembered=typeof cycleMemory!=='undefined'?cycleMemory.entry('gameOfLife'):undefined;
    const displayMode=active?gameOfLifeMode:remembered??gameOfLifeMode;
    dom.btnGameOfLife.classList.toggle('simulation-active', active);
    const stars = (active||remembered!==undefined) && displayMode !== 'personal' ? (displayMode === 'shuffle' ? 1 : 2) : 0;
    dom.btnGameOfLife.querySelectorAll('[data-gol-star]').forEach((star, index) => {
        star.style.display = index < stars ? '' : 'none';
    });
    const preset = Object.entries(C.GAME_OF_LIFE_PRESETS).find(([, rules]) => JSON.stringify(rules) === JSON.stringify(cloneGameOfLifeRules(gameOfLifeRules)))?.[0];
    const name = preset ? document.getElementById(preset)?.textContent.trim() : getText('cycle_custom');
    const title = getText('tooltip_gameOfLife');
    dom.btnGameOfLife.setAttribute('aria-label', title + (active ? ': ' + name : ''));
    if (!dom.btnGameOfLife.hasAttribute('data-preset-tooltip-suppressed')) dom.btnGameOfLife.title = title;
}

function setPersonalGameOfLifeRules(rules) {
    const slots = gameOfLifeCycle.map(cloneGameOfLifeRules);
    slots[0] = cloneGameOfLifeRules(rules);
    const sources = [...gameOfLifeSources];
    sources[0] = 'yours';
    setGameOfLifeCycle(slots, 0, sources, rules);
}

function setGameOfLifeCycle(slots, index, sources = gameOfLifeSources, yoursRules = personalGameOfLifeRules) {
    const genetics = gameOfLifeRules.genetics;
    const deadColor = gameOfLifeRules.deadColor;
    gameOfLifeCycle = normalizeEvolutionCycle(slots, defaultGolCycle);
    gameOfLifeSources = normalizeCycleSources(sources, gameOfLifeCycle, C.GAME_OF_LIFE_PRESETS);
    personalGameOfLifeRules = cloneGameOfLifeRules(yoursRules);
    gameOfLifeMode = ['personal', 'shuffle', 'coral'][index];
    gameOfLifeRules = cloneGameOfLifeRules(gameOfLifeCycle[index]);
    if (genetics === 'palette-order') gameOfLifeRules.genetics = genetics;
    if (deadColor === 'luminance') gameOfLifeRules.deadColor = deadColor;
    persistEvolutionCycle('colorGridGolCycleMembership', gameOfLifeCycle);
    persistEvolutionCycle('colorGridGolCycleMembershipIdentity', { sources: gameOfLifeSources, yoursRules: personalGameOfLifeRules });
    updateGameOfLifeButtonUI();
    window.logArtEvent('Game of Life Mode Changed', JSON.stringify({
        ...getGameOfLifeRecordingRules(), mode: armedSimulation === 'gameOfLife' ? gameOfLifeMode : 'off'
    }));
}

function restoreGameOfLifeRules(snapshot) {
    gameOfLifeRules = cloneGameOfLifeRules(snapshot);
    // Missing fields in old recipes restore RGB genetics and the first sorted color as dead.
    if (snapshot.genetics === 'palette-order') gameOfLifeRules.genetics = snapshot.genetics;
    if (snapshot.deadColor !== undefined && !['current', 'luminance'].includes(snapshot.deadColor)) throw Error('Invalid Game of Life dead color');
    if (snapshot.deadColor === 'luminance') gameOfLifeRules.deadColor = 'luminance';
    gameOfLifeMode = ['shuffle', 'coral'].includes(snapshot.cycleMode) ? snapshot.cycleMode : 'personal';
    // Older recordings have one personal snapshot and two fixed preset shortcuts.
    const legacySlots = [snapshot.personalRules || snapshot, ...defaultGolCycle.slice(1)];
    gameOfLifeCycle = normalizeEvolutionCycle(snapshot.cycleSlots || legacySlots, defaultGolCycle);
    gameOfLifeCycle[['personal', 'shuffle', 'coral'].indexOf(gameOfLifeMode)] = cloneGameOfLifeRules(snapshot);
    gameOfLifeSources = normalizeCycleSources(snapshot.cycleSources, gameOfLifeCycle, C.GAME_OF_LIFE_PRESETS);
    personalGameOfLifeRules = cloneGameOfLifeRules(snapshot.personalRules || snapshot);
    updateGameOfLifeButtonUI();
}

function cycleGameOfLifeMode() {
    if (isLifePlaying && armedSimulation !== 'gameOfLife') return;
    const current = armedSimulation === 'gameOfLife' ? gameOfLifeMode : 'off';
    const next = nextEvolutionMode(current, ['off', 'personal', 'shuffle', 'coral']);
    if (next === 'off') {
        armSimulation(null);
    } else {
        const genetics = gameOfLifeRules.genetics;
        const deadColor = gameOfLifeRules.deadColor;
        if (current === 'off') armSimulation('gameOfLife');
        gameOfLifeMode = next;
        gameOfLifeRules = cloneGameOfLifeRules(gameOfLifeCycle[['personal', 'shuffle', 'coral'].indexOf(next)]);
        if (genetics === 'palette-order') gameOfLifeRules.genetics = genetics;
        if (deadColor === 'luminance') gameOfLifeRules.deadColor = deadColor;
    }
    updateGameOfLifeButtonUI();
    window.logArtEvent('Game of Life Mode Changed', JSON.stringify({ ...getGameOfLifeRecordingRules(), mode: next }));
}

function cloneChiFlowRules(rules) {
    return { awakening: [...rules.awakening], flow: [...rules.flow], reach: rules.reach,
        ...(Number.isInteger(rules.reachOffset) ? { reachOffset: rules.reachOffset } : {}),
        ...(Number.isInteger(rules.reachPercent) ? { reachPercent: rules.reachPercent } : {}) };
}

function getChiFlowRecordingRules() {
    const recorded = rules => ({ awakening: [...rules.awakening], flow: [...rules.flow],
        reach: resolveChiReach(rules, paletteLen()) });
    const slots = chiFlowCycle.map(recorded);
    return { ...recorded(getActiveChiFlowRules()), cycleMode: chiFlowMode,
        personalRules: recorded(personalChiFlowRules), cycleSlots: slots,
        cycleSources: normalizeCycleSources(chiFlowSources, slots, C.CHI_FLOW_PRESETS) };
}

function updateChiFlowButtonUI() {
    const active = armedSimulation === 'sandpile';
    const remembered=typeof cycleMemory!=='undefined'?cycleMemory.entry('sandpile'):undefined;
    const displayMode=active?chiFlowMode:remembered??chiFlowMode;
    dom.btnSandpile.classList.toggle('simulation-active', active);
    const stars = (active||remembered!==undefined) && displayMode !== 'personal' ? (displayMode === 'ripples' ? 1 : 2) : 0;
    dom.btnSandpile.querySelectorAll('[data-chi-star]').forEach((star, index) => {
        star.style.display = index < stars ? '' : 'none';
    });
    const source = tutorialChiFlowElectric ? 'Electric' : chiFlowSources[['personal', 'ripples', 'nova'].indexOf(chiFlowMode)];
    const preset = C.CHI_FLOW_PRESETS[source] ? source :
        Object.entries(C.CHI_FLOW_PRESETS).find(([, rules]) => JSON.stringify(rules) === JSON.stringify(chiFlowRules))?.[0];
    const name = preset ? getText('chi_preset_' + preset.toLowerCase()) : getText('cycle_custom');
    const label = getText('chi_modal_title') + (active ? ': ' + name : '');
    dom.btnSandpile.setAttribute('aria-label', label);
    if (!dom.btnSandpile.hasAttribute('data-preset-tooltip-suppressed')) dom.btnSandpile.title = label;
}

function setPersonalChiFlowRules(rules) {
    const slots = chiFlowCycle.map(cloneChiFlowRules);
    slots[0] = cloneChiFlowRules(rules);
    const sources = [...chiFlowSources];
    sources[0] = 'yours';
    setChiFlowCycle(slots, 0, sources, rules);
}

function setChiFlowCycle(slots, index, sources = chiFlowSources, yoursRules = personalChiFlowRules) {
    tutorialChiFlowElectric = false;
    chiFlowCycle = normalizeEvolutionCycle(slots, defaultChiCycle);
    chiFlowSources = normalizeCycleSources(sources, chiFlowCycle, C.CHI_FLOW_PRESETS);
    personalChiFlowRules = cloneChiFlowRules(yoursRules);
    chiFlowMode = ['personal', 'ripples', 'nova'][index];
    chiFlowRules = cloneChiFlowRules(chiFlowCycle[index]);
    persistEvolutionCycle('colorGridChiCycleMembership', chiFlowCycle);
    persistEvolutionCycle('colorGridChiCycleMembershipIdentity', { sources: chiFlowSources, yoursRules: personalChiFlowRules });
    updateChiFlowButtonUI();
    window.logArtEvent('Chi Flow Mode Changed', JSON.stringify({
        ...getChiFlowRecordingRules(), mode: armedSimulation === 'sandpile' ? chiFlowMode : 'off'
    }));
}

function restoreChiFlowRules(snapshot) {
    tutorialChiFlowElectric = false;
    chiFlowRules = cloneChiFlowRules(snapshot);
    chiFlowMode = ['ripples', 'nova'].includes(snapshot.cycleMode) ? snapshot.cycleMode : 'personal';
    // Older recordings have one personal snapshot and two fixed preset shortcuts.
    const legacySlots = [snapshot.personalRules || snapshot, ...defaultChiCycle.slice(1)];
    chiFlowCycle = normalizeEvolutionCycle(snapshot.cycleSlots || legacySlots, defaultChiCycle);
    chiFlowCycle[['personal', 'ripples', 'nova'].indexOf(chiFlowMode)] = cloneChiFlowRules(snapshot);
    chiFlowSources = normalizeCycleSources(snapshot.cycleSources, chiFlowCycle, C.CHI_FLOW_PRESETS);
    personalChiFlowRules = cloneChiFlowRules(snapshot.personalRules || snapshot);
    updateChiFlowButtonUI();
    if (typeof updateContourButtonUI === 'function') updateContourButtonUI();
}

function cycleChiFlowMode() {
    if (isLifePlaying && armedSimulation !== 'sandpile') return;
    tutorialChiFlowElectric = false;
    const current = armedSimulation === 'sandpile' ? chiFlowMode : 'off';
    const next = nextEvolutionMode(current, ['off', 'personal', 'ripples', 'nova']);
    if (next === 'off') {
        armSimulation(null);
    } else {
        if (current === 'off') armSimulation('sandpile');
        chiFlowMode = next;
        chiFlowRules = cloneChiFlowRules(chiFlowCycle[['personal', 'ripples', 'nova'].indexOf(next)]);
    }
    updateChiFlowButtonUI();
    window.logArtEvent('Chi Flow Mode Changed', JSON.stringify({ ...getChiFlowRecordingRules(), mode: next }));
}

function resetFibonacciRuntime(previous = fibonacciState, mode = previous?.mode ?? FIBONACCI_MODES[0]) {
    fibonacciState = createFibonacciState(n, previous?.orientation, mode,
        previous?.colorAdvance ?? fibonacciColorAdvance, previous?.seed, previous?.version);
    if (mode === 'golden-waves' && fibonacciState.waves) {
        if (previous?.sources) {
            setGoldenWaveSources(fibonacciState,previous.smartSources??true,previous.seed,previous.sourceCount??2);
            if(previous.n===n)fibonacciState.sources=[...previous.sources];
        } else if (!isMacroPlaying && !isExecutingMacroCommand && (fibonacciSmartSources||fibonacciSourceCount>2)) setGoldenWaveSources(fibonacciState,fibonacciSmartSources,crypto.getRandomValues(new Uint32Array(1))[0],fibonacciSourceCount);
        setGoldenWaveNeighbors(fibonacciState,previous?.mode==='golden-waves'&&previous.waveNeighbors===8);
        setGoldenWaveWrap(fibonacciState,previous?.mode==='golden-waves'&&previous.waveWrap===true);
    }
    if (isRecursiveFibonacciMode(mode)) {
        const settings = previous?.recursiveSettings ??
            (isRecursiveFibonacciMode(previous?.mode) || isMacroPlaying || isExecutingMacroCommand ? undefined : fibonacciRecursiveSettings);
        if (settings) fibonacciState.recursiveSettings = settings;
    }
    if (mode === 'corners') {
        const roundness = previous?.mode === 'corners' ? previous.roundness
            : isMacroPlaying || isExecutingMacroCommand ? undefined : fibonacciCornerRoundness;
        if (roundness !== undefined) fibonacciState.roundness = roundness;
    }
    if (mode === 'bloom' && previous?.mode !== 'bloom' && !isMacroPlaying && !isExecutingMacroCommand) {
        setBloomRotation(fibonacciState, fibonacciBloomRotation);
    }
    if (mode === 'crystal') {
        const settings = previous ? previous.crystalSettings : fibonacciCrystalSettings;
        if (settings) fibonacciState.crystalSettings = settings;
    }
    if (fibonacciState.map && previous?.map) {
        fibonacciState.map.settings = previous.map.settings;
        if (mode === 'apollonian') {
            // Go Dark is a fresh packing. Derive it from the recorded run so
            // existing GO_DARK macro events can reproduce the same reset.
            const { version, layoutSeed } = previous.map;
            fibonacciState.map = version === 1 ? { ...previous.map, frame: 0, front: 0 } : {
                ...fibonacciState.map, version, layoutSeed: (Math.imul(layoutSeed, 1664525) + 1013904223) >>> 0
            };
        }
    } else if (fibonacciState.map) {
        fibonacciState.map.settings = fibonacciMapSettings[mode];
    }
}

function getFibonacciState() {
    if (fibonacciState?.n !== n) resetFibonacciRuntime();
    return fibonacciState;
}

function getFibonacciSnapshot() {
    const state = getFibonacciState();
    // Wave buffers evolve in place. History/project snapshots own their arrays.
    return state.waves ? validateFibonacciState(state) : { ...state };
}

function runFibonacciEvolution(context) {
    const recordedPalette = isMacroPlaying || isExecutingMacroCommand ? macroPaletteContext.recordedIndex() : null;
    return runFibonacciGeneration({
        ...context, growthPaletteSize: C.PALETTES[recordedPalette]?.colors.length
    }, getFibonacciState());
}

function restoreFibonacciState(state) {
    if (state.n !== n) throw new Error('Fibonacci board size mismatch');
    if (armedSimulation !== 'fibonacci') armSimulation('fibonacci');
    fibonacciState = state;
    updateFibonacciButtonUI();
}

function applyFibonacciPreferences(state) {
    state.colorAdvance = fibonacciColorAdvance;
    if(state.mode==='golden-waves'){setGoldenWaveNeighbors(state,false);setGoldenWaveWrap(state,false);}
    if(state.mode==='golden-waves' && ((state.sourceCount??2)!==fibonacciSourceCount || (state.smartSources??Boolean(state.sources))!==fibonacciSmartSources)) setGoldenWaveSources(state,fibonacciSmartSources,state.seed,fibonacciSourceCount);
    if (isRecursiveFibonacciMode(state.mode)) applyRecursiveSpiralSettings(state, fibonacciRecursiveSettings);
    else if (state.mode === 'crystal') state.crystalSettings = fibonacciCrystalSettings;
    else if (state.map) state.map = { ...state.map, settings: fibonacciMapSettings[state.mode] };
    if (state.mode === 'corners') setCornerRoundness(state, fibonacciCornerRoundness);
    if (state.mode === 'bloom') setBloomRotation(state, fibonacciBloomRotation);
}

function updateFibonacciButtonUI() {
    const control = activeEvolutionControl();
    const active = control === 'fibonacci';
    const mode = active ? getFibonacciState().mode : cycleMemory.entry('fibonacci') ?? FIBONACCI_MODES[0];
    // Legacy checkpoints keep their engine mode and use the current spiral symbol.
    const displayMode = FIBONACCI_MODES.includes(mode) ? mode : 'recursive';
    dom.btnFibonacci.dataset.mode = displayMode;
    dom.btnFibonacci.classList.toggle('simulation-active', active);
    dom.btnFibonacci.setAttribute('aria-pressed', String(active));
    dom.btnFibonacci.title = `${getText('help_fibonacci')} · ${getText('fibonacci_' + displayMode)}`;
    dom.btnFibonacci.setAttribute('aria-label', dom.btnFibonacci.title);
    const combined = experimentalSimulations.visible('patternsCombined');
    for (const { id, button, key } of PATTERN_EVOLUTIONS) {
        const element = document.getElementById(button);
        element.classList.toggle('simulation-active', control === id);
        element.setAttribute('aria-pressed', String(control === id));
        if (id === 'crystal') {
            if (combined && !element.querySelector('[data-tessellation-mode]')) {
                element.querySelector('svg').dataset.tessellationMode = id;
                for (const pattern of PATTERN_EVOLUTIONS.filter(({id})=>TESSELLATION_MODES.includes(id) && id !== 'crystal')) {
                    const icon = document.querySelector('#'+pattern.button+' > svg').cloneNode(true);
                    icon.dataset.tessellationMode = pattern.id;
                    element.append(icon);
                }
            }
            const displayed = combined ? (control === id ? fibonacciState.mode : cycleMemory.entry(id) ?? id) : id;
            for (const icon of element.querySelectorAll('[data-tessellation-mode]')) {
                icon.style.display = icon.dataset.tessellationMode === displayed ? '' : 'none';
            }
            element.title = combined ? getText('drawer_tessellations') + ' · ' + getText('fibonacci_' + displayed) : getText(key);
        } else element.title = getText(key);
        element.setAttribute('aria-label', element.title);
    }
}

function selectFibonacciMode(mode) {
    const state = getFibonacciState();
    const changed = state.mode !== mode;
    if (changed && isLifePlaying && liveWindSegmentStart && liveWindSegmentStart === simulationStartState &&
        !isMacroPlaying && !isExecutingMacroCommand) {
        windPainter?.stop();
        // Preserve the painted ring before subsequent generations use the new mode.
        recordLiveInputCheckpoint(getCurrentState({ forHistory: true }), 'brush', { preserveFibonacciArtwork: true });
    }
    if (mode === 'crystal' && state.mode !== mode) state.crystalSettings = fibonacciCrystalSettings;
    const layoutSeed = changed && mode === 'apollonian' && !isExecutingMacroCommand
        ? Math.floor(Math.random() * 2 ** 32) : state.seed;
    setFibonacciMode(state, mode, layoutSeed);
    if (changed && isRecursiveFibonacciMode(mode)) applyRecursiveSpiralSettings(state, fibonacciRecursiveSettings);
    if (changed && mode === 'corners' && !isMacroPlaying && !isExecutingMacroCommand) {
        setCornerRoundness(state, fibonacciCornerRoundness);
    }
    if (changed && mode === 'bloom' && !isMacroPlaying && !isExecutingMacroCommand) {
        setBloomRotation(state, fibonacciBloomRotation);
    }
    if (changed && mode === 'golden-waves' && !isMacroPlaying && !isExecutingMacroCommand){setGoldenWaveSources(state,fibonacciSmartSources,crypto.getRandomValues(new Uint32Array(1))[0],fibonacciSourceCount);setGoldenWaveNeighbors(state,false);setGoldenWaveWrap(state,false);}
    if (changed && state.map) state.map.settings = fibonacciMapSettings[mode];
    updateFibonacciButtonUI();
}

function saveFibonacciSettings(draft, mode, patternDrafts) {
    const { colorAdvance } = draft;
    if (armedSimulation !== 'fibonacci' || !experimentalSimulations.visible(activeEvolutionControl()) ||
        isMacroLoaded || isMacroPlaying || isExecutingMacroCommand || !isFibonacciColorAdvance(colorAdvance)) return false;
    const state = getFibonacciState();
    let tessellationSettings;
    if (FIBONACCI_MODES.includes(state.mode) && FIBONACCI_MODES.includes(mode)) {
        const settings = {...patternDrafts, [mode]:draft};
        const waves = settings['golden-waves'];
        const corners = settings.corners;
        const bloom = settings.bloom;
        if (waves && (typeof waves.smartSources !== 'boolean' || !isGoldenWaveSourceCount(waves.sourceCount))) return false;
        if (corners && !isCornerRoundness(corners.roundness)) return false;
        if (bloom && !isBloomRotation(bloom.rotation)) return false;
        if (settings.recursive || corners) {
            try { fibonacciRecursiveSettings = validateRecursiveSpiralSettings(
                isRecursiveFibonacciMode(mode) ? draft : settings.recursive ?? corners
            ); } catch { return false; }
        }
        if (corners) fibonacciCornerRoundness = corners.roundness;
        if (bloom) fibonacciBloomRotation = bloom.rotation;
        // If entering Golden Waves, initialize its sources from the draft once.
        if (waves && (mode !== 'golden-waves' || state.mode !== mode)) {
            fibonacciSmartSources = waves.smartSources;
            fibonacciSourceCount = waves.sourceCount;
        }
        if (state.mode !== mode) {
            selectFibonacciMode(mode);
            rememberCurrentCycle();
        }
    }
    if (patternDrafts && experimentalSimulations.visible('patternsCombined') &&
        TESSELLATION_MODES.includes(state.mode) && TESSELLATION_MODES.includes(mode)) {
        try {
            tessellationSettings = Object.fromEntries(
                Object.entries({...patternDrafts, [mode]:draft}).map(([id, settings]) => [
                    id, id === 'crystal' ? validateCrystalSettings(settings) : validateMapSettings(id, settings)
                ])
            );
        } catch { return false; }
        if (state.mode !== mode) {
            selectFibonacciMode(mode);
            rememberCurrentCycle();
        }
        for (const [id, settings] of Object.entries(tessellationSettings)) {
            if (id === 'crystal') fibonacciCrystalSettings = settings;
            else fibonacciMapSettings[id] = settings;
        }
    }
    if (state.mode === 'golden-waves') {
        if (typeof draft.smartSources !== 'boolean' || !isGoldenWaveSourceCount(draft.sourceCount)) return false;
        if (draft.smartSources !== fibonacciSmartSources || (state.smartSources??Boolean(state.sources)) !== draft.smartSources || (state.sourceCount??2)!==draft.sourceCount) setGoldenWaveSources(state,draft.smartSources,crypto.getRandomValues(new Uint32Array(1))[0],draft.sourceCount);
        setGoldenWaveNeighbors(state,false);
        setGoldenWaveWrap(state,false);
        fibonacciSmartSources = draft.smartSources;
        fibonacciSourceCount = draft.sourceCount;
    } else if (isRecursiveFibonacciMode(state.mode)) {
        let settings;
        try { settings = validateRecursiveSpiralSettings(draft); } catch { return false; }
        if (state.mode === 'corners') {
            if (!isCornerRoundness(draft.roundness)) return false;
            fibonacciCornerRoundness = draft.roundness;
            setCornerRoundness(state, fibonacciCornerRoundness);
        }
        fibonacciRecursiveSettings = settings;
        applyRecursiveSpiralSettings(state, settings);
    } else if (state.mode === 'bloom') {
        if (!isBloomRotation(draft.rotation)) return false;
        fibonacciBloomRotation = draft.rotation;
        setBloomRotation(state, fibonacciBloomRotation);
    } else if (state.mode === 'crystal') {
        let crystalSettings;
        try { crystalSettings = tessellationSettings?.crystal ?? validateCrystalSettings(draft); } catch { return false; }
        fibonacciCrystalSettings = crystalSettings;
        state.crystalSettings = crystalSettings;
    } else if (state.map) {
        let settings;
        try { settings = tessellationSettings?.[state.mode] ?? validateMapSettings(state.mode, draft); } catch { return false; }
        fibonacciMapSettings = { ...fibonacciMapSettings, [state.mode]: settings };
        state.map = { ...state.map, settings };
    }
    fibonacciColorAdvance = state.colorAdvance = colorAdvance;
    window.logArtEvent('SIMULATION_RULES', getSimulationRecordingDetails());
    persistWorkspaceSettings(getWorkspaceSettings());
    settingsProfiles?.scheduleCapture();
    return true;
}

function cycleFibonacciMode(control = 'fibonacci', modes = FIBONACCI_MODES) {
    if (!matchesEvolutionControl(control)) {
        activateFibonacciControl(modes[0]);
    } else {
        const current = getFibonacciState().mode;
        const next = nextEvolutionMode(current === 'continuous' ? modes.at(-1) : current, [...modes, 'off']);
        if (next === 'off') {
            armSimulation(null);
            window.logArtEvent('Fibonacci Off', '---');
            return;
        }
        selectFibonacciMode(next);
    }
    window.logArtEvent('SIMULATION_RULES', getSimulationRecordingDetails());
}

function activateFibonacciControl(mode) {
    armSimulation('fibonacci', { fibonacciEntry: mode });
}

function togglePattern(mode) {
    if (matchesEvolutionControl(mode)) {
        if (isLifePlaying) return;
        armSimulation(null);
        window.logArtEvent('Fibonacci Off', '---');
        return;
    }
    activateFibonacciControl(mode);
    window.logArtEvent('SIMULATION_RULES', getSimulationRecordingDetails());
}

function getTreeRules(){return replayTreeRules??treeModeRules(treeRules);}
function getTreeBrush(){return replayTreeBrush??{color:selectedColor??null,rainbow:isRainbowModeActive};}
function getTreeSnapshot(){return {treeVersion:1,rules:{...getTreeRules()},brush:{...getTreeBrush()},state:restoreTreeState(treeState?.n===n?treeState:createTreeState(n))};}
function restoreTreeSnapshot(value,{preservePreferences=false}={}){
    const snapshot=validateTreeSnapshot(value);
    if(armedSimulation!=='tree')armSimulation('tree',{preserveTreePreferences:preservePreferences});
    treeState=preservePreferences&&(getTreeRules().mode??'classic')!==(snapshot.rules.mode??'classic')?createTreeState(n,snapshot.state.random):snapshot.state;
    if(isMacroPlaying||isExecutingMacroCommand){replayTreeRules=snapshot.rules;replayTreeBrush=snapshot.brush;}
    else {replayTreeRules=null;replayTreeBrush=null;if(!preservePreferences){treeRules=updateTreePreferences(treeRules,snapshot.rules);restoreCracksBrush(snapshot.brush);}}
    updateTreeButtonUI();
}
function runTreeEvolution(context){
    const result=runTreeGeneration(context,treeState,getTreeRules(),getTreeBrush());treeState=result.nextTreeState;return result.nextBoardState;
}
function updateTreeButtonUI(){
    updateTreeGrowthDebug();
    if(!dom.btnTree)return;
    dom.btnTree.classList.toggle('simulation-active',armedSimulation==='tree');
    dom.btnTree.setAttribute('aria-pressed',String(armedSimulation==='tree'));
    const selected=armedSimulation==='tree'?(getTreeRules().mode??'classic'):(typeof cycleMemory!=='undefined'?cycleMemory.entry('tree'):undefined)??DEFAULT_TREE_CYCLE_MODE;
    const mode=armedSimulation==='tree'||evolutionPreviewCycle('tree').includes(selected)?selected:DEFAULT_TREE_CYCLE_MODE;
    dom.btnTree.dataset.treeMode=mode;
    const variant=dom.btnTree.querySelector('.tree-variant-label');
    if(variant)variant.textContent=({'living-a':'א׳',living:'ב׳','living-c':'ג׳','living-d':'ד׳','living-e':'ה׳','living-f':'ו׳','living-g':'ז׳','living-h':'ח׳'})[mode]??'';
    dom.btnTree.title=getText('help_tree')+' · '+getText('tree_mode_'+mode);dom.btnTree.setAttribute('aria-label',dom.btnTree.title);
}
function selectTreeMode(mode){
    if(!TREE_MODES.includes(mode))throw Error('Invalid Tree mode');
    const changed=(getTreeRules().mode??'classic')!==mode;
    treeRules=selectTreePreferencesMode(treeRules,mode);
    if(changed)treeState=createTreeState(n,treeState?.random);
    updateTreeButtonUI();
}
function toggleTreeSimulation(){
    if(!experimentalSimulations.visible('tree')&&!isMacroPlaying&&!isExecutingMacroCommand)return;
    if(isMacroLoaded&&!isExecutingMacroCommand)stopMacro();
    const current=armedSimulation==='tree'?(getTreeRules().mode??'classic'):'off';
    const modes=isMacroPlaying||isExecutingMacroCommand?TREE_MODES:evolutionPreviewCycle('tree');
    const next=current!=='off'&&!modes.includes(current)?modes[0]:nextEvolutionMode(current,['off',...modes]);
    if(next==='off'){const snapshot=getTreeSnapshot();armSimulation(null);window.logArtEvent('Tree Mode Changed',JSON.stringify({mode:'off',...snapshot}));}
    else {if(armedSimulation!=='tree')armSimulation('tree');selectTreeMode(next);window.logArtEvent('SIMULATION_RULES',getSimulationRecordingDetails());}
    updateTreeButtonUI();
}
function saveTreeSettings(mode, edits) {
    if (!experimentalSimulations.visible('tree') || armedSimulation !== 'tree' || isBreathing ||
        isMacroLoaded || isMacroPlaying || isExecutingMacroCommand || !TREE_MODES.includes(mode)) return false;
    let preferences = treeRules;
    for (const rules of edits) preferences = updateTreePreferences(preferences, rules);
    const changed = (getTreeRules().mode ?? 'classic') !== mode;
    treeRules = selectTreePreferencesMode(preferences, mode);
    if (changed) {
        treeState = createTreeState(n, treeState?.random);
        updateTreeButtonUI();
        rememberCurrentCycle();
    }
    recordLiveSimulationRules('tree');
    persistWorkspaceSettings(getWorkspaceSettings());
    settingsProfiles?.scheduleCapture();
    return true;
}

function getPulseRules(){return replayPulseRules??pulseRules;}
function newPulseEmissionSeed() {
    return crypto.getRandomValues(new Uint32Array(1))[0];
}
function readPulseDarkSeed(details) {
    if (!details.startsWith('pulse-seed:')) return undefined;
    const match = /^pulse-seed:(\d{1,10})$/.exec(details);
    if (!match || Number(match[1]) > 0xffffffff) throw Error('Invalid Pulse Sparks reset seed');
    return Number(match[1]);
}
function pulseRuntimeForBoard(rules) {
    if (pulseState?.n !== n) pulseState = createPulseState(n);
    if (pulseUsesSeed(rules) && pulseState.emissionSeed === undefined) {
        pulseState.emissionSeed = newPulseEmissionSeed();
    }
    return pulseState;
}
function getPulseSnapshot(){
    const rules = getPulseRules();
    return {pulseVersion:1,rules:{...rules,
        ...(rules.fibonacciImpact ? {lotusTrailVersion:rules.lotusTrailVersion ?? LOTUS_TRAIL_VERSION} : {})
    },state:restorePulseState(pulseRuntimeForBoard(rules)),
        cycleVersion:PULSE_CYCLE_VERSION,cycleIndex:pulseCycleIndex()};
}
function pulseCycleIndex() {
    return replayPulseRules ? replayPulseCycleIndex : pulseCycle.index;
}
function pulsePresetLabel(mode) {
    const source = pulseCycle.sources[PULSE_PRESET_CYCLE.indexOf(mode)];
    return source && !source.startsWith('custom-') ? 'pulse_preset_' + source : 'cycle_manual';
}
function restorePulseSnapshot(value,{preservePreferences=false}={}){
    const snapshot=validatePulseSnapshot(value);
    const seed = preservePreferences && pulseState?.n === n ? pulseState.emissionSeed : undefined;
    if(armedSimulation!=='pulseSparks')armSimulation('pulseSparks');
    pulseState=snapshot.state;
    if (pulseState.emissionSeed === undefined && seed !== undefined) pulseState.emissionSeed = seed;
    const index = pulseSnapshotCycleIndex(snapshot);
    if(isMacroPlaying||isExecutingMacroCommand) {
        replayPulseRules=snapshot.rules;
        replayPulseCycleIndex=index;
    } else {
        replayPulseRules=null;
        if(!preservePreferences){
            pulseRules=snapshot.rules;
            pulseCycle.index=index;
            pulseRulesFromArtwork=true;
        }
    }
    updatePulseButtonUI();
}
function runPulseEvolution() {
    const rules = getPulseRules();
    const result = runPulseSparksGeneration(n,boardState,palette(),pulseRuntimeForBoard(rules),rules);
    pulseState = result.state;
    return result.board;
}
function currentPulsePreset() {
    return PULSE_PRESET_CYCLE[pulseCycleIndex()];
}
function getPulseSettingsCycle() {
    if (!pulseRulesFromArtwork) return pulseCycle;
    const {index, slots, sources} = pulseCycle;
    const artworkSlot = capturePulseCycleSlot(pulseRules);
    if (JSON.stringify(artworkSlot) === JSON.stringify(slots[index])) return pulseCycle;
    return {...pulseCycle,
        slots:slots.map((slot,position)=>position===index?artworkSlot:slot),
        sources:sources.map((source,position)=>position===index?'custom-'+position:source)};
}
function selectPulsePreset(mode) {
    const index = PULSE_PRESET_CYCLE.indexOf(mode);
    if (index < 0) return;
    pulseCycle.index = index;
    const {squareImpact, mixed, ...current} = pulseRules;
    pulseRules = {...current,...pulseCycle.slots[index],collisionPolicy:'priority'};
    pulseRulesFromArtwork = false;
    modals?.refreshPulsePreferences();
}
function updatePulseButtonUI() {
    const button = dom.btnPulseSparks;
    if (!button) return;
    const active = armedSimulation === 'pulseSparks';
    const mode = active ? currentPulsePreset()
        : cycleMemory.entry('pulseSparks') ?? PULSE_PRESET_CYCLE[0];
    const recordedRules = replayPulseRules ?? (active && pulseRulesFromArtwork ? pulseRules : null);
    const recordedPreset = recordedRules ? pulsePresetForRules(recordedRules) : undefined;
    const glyph = recordedRules?.sourceMode === 'square' ? 'classic' : recordedPreset === 'crosscurrent' ? recordedPreset : mode;
    setPulseCycleGlyph(button.querySelector('svg'), glyph);
    const label = recordedRules ? (recordedPreset ? 'pulse_preset_' + recordedPreset : 'cycle_manual') : pulsePresetLabel(mode);
    button.classList.toggle('simulation-active',active);
    button.setAttribute('aria-pressed',String(active));
    button.title = getText('help_pulseSparks') + ' · ' + getText(label);
    button.setAttribute('aria-label',button.title);
}
function cyclePulsePreset() {
    if (armedSimulation !== 'pulseSparks') {
        armSimulation('pulseSparks');
        selectPulsePreset(PULSE_PRESET_CYCLE[0]);
    } else {
        const next = nextEvolutionMode(currentPulsePreset(),['off', ...PULSE_PRESET_CYCLE]);
        if (next === 'off') {
            const snapshot = getPulseSnapshot();
            armSimulation(null);
            window.logArtEvent('Pulse Sparks Mode Changed',JSON.stringify({mode:'off', ...snapshot}));
            updatePulseButtonUI();
            return;
        }
        selectPulsePreset(next);
    }
    window.logArtEvent('SIMULATION_RULES',getSimulationRecordingDetails());
    updatePulseButtonUI();
}
function setPulseEmissionInterval(value) {
    if (!isPulseEmissionInterval(value) || value === pulseRules.emissionInterval || isMacroLoaded || isMacroPlaying) return;
    pulseRules.emissionInterval = value;
    recordLiveSimulationRules('pulseSparks');
    persistWorkspaceSettings(getWorkspaceSettings());
    settingsProfiles?.scheduleCapture();
}

function setPulseCollisionNeighborMode(value) {
    if (!PULSE_NEIGHBOR_OPTIONS.includes(value) || value === pulseRules.collisionNeighborMode || isMacroLoaded || isMacroPlaying) return;
    pulseRules.collisionNeighborMode = value;
    recordLiveSimulationRules('pulseSparks');
    persistWorkspaceSettings(getWorkspaceSettings());
    settingsProfiles?.savePulseCycle();
}

function setPulseVisibility(visible) {
    pulseRules.showPulses = visible;
    if (armedSimulation === 'pulseSparks' || (armedSimulation === 'spiral' && spiralMode === 'pulse_sparks')) {
        renderToScreen(null);
    }
    persistWorkspaceSettings(getWorkspaceSettings());
    settingsProfiles?.scheduleCapture();
}

function savePulseSettings(slots,index,sources,controlPresets,presets,behavior) {
    if (armedSimulation!=='pulseSparks'||isBreathing||isMacroLoaded||isMacroPlaying) return false;
    pulseCycle = validatePulseCycle({version:PULSE_CYCLE_VERSION,slots,index,sources,presets});
    pulseRules = validatePulsePreferences({...pulseRules,...behavior});
    selectPulsePreset(PULSE_PRESET_CYCLE[index]);
    pulseControlPresets = validatePulseControlPresets(controlPresets);
    rememberCurrentCycle();
    updatePulseButtonUI();
    recordLiveSimulationRules('pulseSparks');
    persistWorkspaceSettings(getWorkspaceSettings());
    settingsProfiles?.savePulseCycle();
    return true;
}

function getNetworkRules(){return replayNetworkRules??networkRules;}
function getNetworkSnapshot(){return {networkVersion:1,rules:{...getNetworkRules()},state:restoreNetworkState(networkState?.n===n?networkState:createNetworkState(n))};}
function restoreNetworkSnapshot(value,{preservePreferences=false}={}){
    const snapshot=validateNetworkSnapshot(value);
    if (armedSimulation !== 'network') armSimulation('network');
    networkState=snapshot.state;
    if(isMacroPlaying||isExecutingMacroCommand)replayNetworkRules=snapshot.rules;
    else {replayNetworkRules=null;replayPulseRules=null;if(!preservePreferences)networkRules=snapshot.rules;}
    updateNetworkButtonUI();
    updatePulseButtonUI();
}
function runNetworkEvolution(context){const result=runNetworkGeneration({...context,originalPalette:C.PALETTES[activePaletteIndex].originalColors,networkRules:getNetworkRules()},networkState);networkState=result.nextNetworkState;return result.nextBoardState;}
function updateNetworkButtonUI(){
    if(!dom.btnNetwork)return;
    dom.btnNetwork.classList.toggle('simulation-active',armedSimulation==='network');
    dom.btnNetwork.setAttribute('aria-pressed',String(armedSimulation==='network'));
    dom.btnNetwork.title=getText('help_network');
    dom.btnNetwork.setAttribute('aria-label',dom.btnNetwork.title);
}
function toggleNetworkSimulation(){
    if(isMacroLoaded&&!isExecutingMacroCommand)stopMacro();
    if(armedSimulation==='network'){
        if(isLifePlaying)return;
        const snapshot=getNetworkSnapshot();
        armSimulation(null);
        window.logArtEvent('Network Mode Changed',JSON.stringify({mode:'off',...snapshot}));
    }else{
        armSimulation('network');
        window.logArtEvent('SIMULATION_RULES',getSimulationRecordingDetails());
    }
    updateNetworkButtonUI();
}
function saveNetworkSettings(value){
    if(armedSimulation!=='network'||isBreathing||isMacroLoaded||isMacroPlaying)return false;
    networkRules=validateNetworkRules(value);updateNetworkButtonUI();recordLiveSimulationRules('network');persistWorkspaceSettings(getWorkspaceSettings());settingsProfiles?.scheduleCapture();return true;
}

function getOilRules(){return replayOilRules??oilRules;}
function getOilSnapshot(){return {oilVersion:1,rules:{...getOilRules()},state:restoreOilState(oilState?.n===n?oilState:createOilState(n))};}
function restoreOilSnapshot(value,{preservePreferences=false}={}){
    const snapshot=validateOilSnapshot(value);
    if(armedSimulation!=='oil')armSimulation('oil');
    oilState=snapshot.state;
    if(isMacroPlaying||isExecutingMacroCommand)replayOilRules=snapshot.rules;
    else {replayOilRules=null;if(!preservePreferences)oilRules=snapshot.rules;}
}
function runOilEvolution(context){const result=runOilGeneration({...context,oilRules:getOilRules()},oilState);oilState=result.nextOilState;return result.nextBoardState;}

function saveIslandsSettings(tuning, oil, mode) {
    if (armedSimulation !== 'islands' || isBreathing || isMacroLoaded || isMacroPlaying ||
        isExecutingMacroCommand || !['classic', 'oil'].includes(mode)) return false;
    const nextOil = validateOilRules(oil);
    const current = islandsSession?.mode ?? 'classic';
    const nextMode = current === 'proximity' && mode === 'classic' ? current : mode;
    const currentOil = islandsSession?.oilRules ?? oilRules;
    const oilChanged = Object.keys(nextOil).some(key => nextOil[key] !== currentOil[key]);
    if (!saveEvolutionTuning('islands', tuning)) return false;
    oilRules = nextOil;
    if (current !== nextMode) {
        setManualIslandsMode(nextMode);
        updateIslandsButtonUI();
        rememberCurrentCycle();
        window.logArtEvent('Islands Mode Changed', JSON.stringify(islandsSession));
    } else if (nextMode === 'oil' && oilChanged) {
        islandsSession.oilRules = {...oilRules};
        recordLiveSimulationRules('islands');
    }
    persistWorkspaceSettings(getWorkspaceSettings());
    settingsProfiles?.scheduleCapture();
    return true;
}

function getInkRules(){return replayInkRules??inkRules;}
function getInkSnapshot(){return {inkVersion:1,rules:{...getInkRules()},state:restoreInkState(inkState?.n===n?inkState:createInkState(n))};}
function restoreInkSnapshot(value,{preservePreferences=false}={}){
    const snapshot=validateInkSnapshot(value);
    if(armedSimulation!=='ink')armSimulation('ink');
    inkState=snapshot.state;
    if(isMacroPlaying||isExecutingMacroCommand)replayInkRules=snapshot.rules;
    else {replayInkRules=null;if(!preservePreferences)inkRules=snapshot.rules;}
    updateInkButtonUI();
}
function runInkEvolution(context){const result=runInkGeneration({...context,inkRules:getInkRules()},inkState);inkState=result.nextInkState;return result.nextBoardState;}
function colorVorticesCycleMode() {
    const id = matchingFluidPreset('ink', getInkRules())?.id;
    return COLOR_VORTICES_CYCLE.includes(id) ? id : undefined;
}

function selectColorVorticesPreset(id) {
    inkRules = {...FLUID_PRESETS.ink.find(preset => preset.id === id).rules};
}

function cycleColorVorticesPreset() {
    if(isMacroLoaded&&!isExecutingMacroCommand)stopMacro();
    const selected = armedSimulation === 'ink';
    const preset = selected ? matchingFluidPreset('ink', getInkRules()) : undefined;
    const next = nextEvolutionMode(preset?.id, [...COLOR_VORTICES_CYCLE, 'off']);
    if (next !== 'off') {
        if (!selected) armSimulation('ink');
        selectColorVorticesPreset(next);
        window.logArtEvent('SIMULATION_RULES', getSimulationRecordingDetails());
    } else {
        const snapshot = getInkSnapshot();
        armSimulation(null);
        window.logArtEvent('Ink Mode Changed', JSON.stringify({mode:'off', ...snapshot}));
    }
    updateInkButtonUI();
}

function updateInkButtonUI() {
    if (refreshLayoutIcons()) return;
    const button = dom.btnInk;
    if (!button) return;
    const colorVortices = dom.btnColorVortices;
    if (colorVortices) {
        const selected = armedSimulation === 'ink';
        const remembered = cycleMemory.entry('colorVortices', COLOR_VORTICES_CYCLE[0]);
        const entry = COLOR_VORTICES_CYCLE.includes(remembered) ? remembered : COLOR_VORTICES_CYCLE[0];
        const preset = selected ? matchingFluidPreset('ink', getInkRules())
            : FLUID_PRESETS.ink.find(candidate => candidate.id === entry);
        const mode = preset?.id;
        colorVortices.dataset.mode = COLOR_VORTICES_CYCLE.includes(mode) ? mode : COLOR_VORTICES_CYCLE[0];
        colorVortices.classList.toggle('simulation-active', selected);
        colorVortices.setAttribute('aria-pressed', String(selected));
        colorVortices.title = getText('help_ink') + (preset ? ' · ' + fluidPresetCopy(preset, getCurrentLang())[0] : ' · ' + getText('fluid_preset_custom'));
        colorVortices.setAttribute('aria-label', colorVortices.title);
    }
    const activeMode = activeEvolutionControl() === 'ink' ? activeVorticesMode() : undefined;
    const modes = effectiveCircularCycle();
    const remembered = cycleMemory.entry('ink', modes[0]);
    const mode = activeMode ?? (modes.includes(remembered) ? remembered : modes[0]);
    button.dataset.mode = mode;
    button.classList.toggle('simulation-active', Boolean(activeMode));
    button.setAttribute('aria-pressed', String(Boolean(activeMode)));
    button.title = getText(VORTICES_MODES[mode].label);
    button.setAttribute('aria-label', button.title);
}

function selectVorticesMode(mode) {
    const running = isLifePlaying;
    if (running) pauseLife();
    if (mode === 'off') {
        if (armedSimulation === 'spiral') window.logArtEvent('Spiral Mode Changed', 'off');
        else if (armedSimulation === 'gravitationalSort') window.logArtEvent('Gravitational Sort Mode', 'off');
        armSimulation(null);
    } else {
        const {engine} = VORTICES_MODES[mode];
        if (armedSimulation !== engine) armSimulation(engine, {spiralEntry:mode, gravityEntry:mode});
        if (engine === 'gravitationalSort') {
            gsMode = mode;
            vorticesGravityRules = {direction:mode, strength:.6};
            updateGravitationalSortButtonUI();
        } else if (engine === 'spiral') {
            spiralMode = mode;
            Object.assign(vorticesSpiralRules, {method:mode, tornadoVersion:3, tornadoFrame:0});
            updateSpiralButtonUI();
        }
        window.logArtEvent('SIMULATION_RULES', getSimulationRecordingDetails());
    }
    updateInkButtonUI();
    if (running) togglePlayPauseLife();
}

function cycleCircularModes() {
    if (isMacroLoaded && !isExecutingMacroCommand) stopMacro();
    const activeMode = activeEvolutionControl() === 'ink' ? activeVorticesMode() : undefined;
    const nextMode = nextVorticesMode(activeMode ?? 'off', effectiveCircularCycle(), isLifePlaying);
    if (nextMode !== activeMode) selectVorticesMode(nextMode);
}

function canEditVorticesCycle() {
    return !isBreathing && !isMacroLoaded && !isMacroPlaying && !isExecutingMacroCommand &&
        VORTICES_SETTINGS_ENTRY_MODES.includes(activeVorticesMode());
}
function saveInkSettings(value){
    if(armedSimulation!=='ink'||isBreathing||isMacroLoaded||isMacroPlaying)return false;
    inkRules=validateInkRules(value);updateInkButtonUI();recordLiveSimulationRules('ink');persistWorkspaceSettings(getWorkspaceSettings());settingsProfiles?.scheduleCapture();return true;
}

// Running evolutions cycle through active modes; paused cycles retain Off.
function matchesPolyrhythmSettings(state,ratio,coordinated,rotation,blockRotationOnly){
    return (state.coordinated===true)===coordinated &&
        (state.blockRotationOnly===true)===blockRotationOnly &&
        samePolyrhythmRatio(polyrhythmStateRatio(state),ratio) &&
        samePolyrhythmRotation(state.rotation??DEFAULT_POLYRHYTHM_ROTATION,rotation);
}
function configuredPolyrhythmMean(slot) {
    return slot.paletteInfluence ? (slot.circularMean ? 'circular' : 'linear') : undefined;
}
function startPolyrhythmState(ratio,rotation,slot){
    const seed=rotation.skipPercent ? Math.floor(Math.random()*2**32) : 0;
    const {centerBlocks,perimeterWidth}=polyrhythmBlockGroups[polyrhythmUnifiedBlockGroup(polyrhythmIndex)];
    return createPolyrhythmState(n,ratio,false,rotation,seed,configuredPolyrhythmMean(slot),slot.paletteTone,
        {...slot,centerBlocks,perimeterWidth});
}
function renewPolyrhythmState(state){
    return createPolyrhythmState(n,polyrhythmStateRatio(state),state.coordinated===true,
        state.rotation??DEFAULT_POLYRHYTHM_ROTATION,state.rotationRandom,state.paletteMean,state.paletteTone,state);
}
function effectivePolyrhythmRotation(index) {
    return polyrhythmGroupRotation(polyrhythmSlots[index],polyrhythmBlockGroups[polyrhythmUnifiedBlockGroup(index)]);
}
function currentPolyrhythmState(){
    if (!polyrhythmState) {
        const slot = polyrhythmSlots[polyrhythmIndex];
        polyrhythmState=startPolyrhythmState(slot.ratio,effectivePolyrhythmRotation(polyrhythmIndex),slot);
    }
    else if (polyrhythmState.n!==n) polyrhythmState=renewPolyrhythmState(polyrhythmState);
    return polyrhythmState;
}
function getPolyrhythmState(){
    const state=currentPolyrhythmState();
    return restorePolyrhythmState(experimentalSimulations.visible('polyrhythmCircles')
        ? {...state,presetIndex:polyrhythmIndex} : state);
}
function installRecordedPolyrhythm(state) {
    polyrhythmState=state;
    if (state.presetIndex!==undefined) polyrhythmIndex=state.presetIndex;
    else if (experimentalSimulations.visible('polyrhythmCircles') && activePolyrhythmControl()==='polyrhythmCircles') {
        polyrhythmIndex=enabledPolyrhythmCycle()[0];
    }
    updatePolyrhythmButtonUI();
}
function runPolyrhythmEvolution(useBlend=true){
    const blend=useBlend && polyrhythmSlots[polyrhythmIndex].blendSharedBeat;
    if (blend && polyrhythmPreviousColors?.length!==boardState.length) {
        polyrhythmPreviousColors=new Int32Array(boardState.length);
    }
    const previousColors=blend ? polyrhythmPreviousColors : null;
    const state=currentPolyrhythmState();
    const blendBeat=runPolyrhythmGeneration(n,boardState,state,previousColors,state.paletteMean ? paletteLen() : undefined);
    return previousColors && blendBeat ? {previousColors} : null;
}
function selectPolyrhythmSlot(index) {
    const slot=polyrhythmSlots[index];
    const {ratio}=slot;
    const rotation=effectivePolyrhythmRotation(index);
    polyrhythmIndex=index;
    polyrhythmDisplayHistory=null;
    polyrhythmTransition=null;
    if (polyrhythmPaletteFrameVisible && !usesPolyrhythmPaletteFrames(slot)) renderToScreen(null);
    if (!polyrhythmState) return false;
    const mean=configuredPolyrhythmMean(slot);
    const tone=mean ? slot.paletteTone : undefined;
    const alternate=mean && slot.paletteAlternate ? true : undefined;
    // A color rule change takes effect on the next shared beat without shifting the rhythm.
    if (!matchesPolyrhythmSettings(polyrhythmState,ratio,false,rotation,slot.blockRotationOnly===true)) {
        polyrhythmState=startPolyrhythmState(ratio,rotation,slot);
        return true;
    }
    const {centerBlocks,perimeterWidth}=polyrhythmBlockGroups[polyrhythmUnifiedBlockGroup(index)];
    const centerChanged=(polyrhythmState.centerBlocks===true)!==centerBlocks;
    const perimeterChanged=(polyrhythmState.perimeterWidth??1)!==perimeterWidth;
    if (centerBlocks) polyrhythmState.centerBlocks=true;
    else delete polyrhythmState.centerBlocks;
    if (perimeterWidth>1) polyrhythmState.perimeterWidth=perimeterWidth;
    else delete polyrhythmState.perimeterWidth;
    if (!centerChanged && !perimeterChanged && polyrhythmState.paletteMean===mean && polyrhythmState.paletteTone===tone &&
        polyrhythmState.paletteAlternate===alternate) return false;
    if (mean) polyrhythmState.paletteMean=mean;
    else delete polyrhythmState.paletteMean;
    if (polyrhythmState.paletteTone!==tone) delete polyrhythmState.paletteTurn;
    if (tone) polyrhythmState.paletteTone=tone;
    else delete polyrhythmState.paletteTone;
    if (alternate) polyrhythmState.paletteAlternate=true;
    else delete polyrhythmState.paletteAlternate;
    return true;
}
function isPolyrhythmControl(control) {
    return control==='polyrhythm' || control==='polyrhythmCircles';
}
function activePolyrhythmControl() {
    return experimentalSimulations.visible('polyrhythmCircles') && polyrhythmUnifiedBlockGroup(polyrhythmIndex)==='circles'
        ? 'polyrhythmCircles' : 'polyrhythm';
}
function polyrhythmControlModes(control) {
    if (control==='polyrhythmCircles') return POLYRHYTHM_CYCLE.filter(index=>polyrhythmUnifiedBlockGroup(index)==='circles');
    if (experimentalSimulations.visible('polyrhythmCircles')) return POLYRHYTHM_CYCLE.filter(index=>polyrhythmUnifiedBlockGroup(index)!=='circles');
    return POLYRHYTHM_CYCLE;
}
function enabledPolyrhythmCycle(control='polyrhythm') {
    const modes=polyrhythmControlModes(control);
    const enabled=modes.filter(index=>{
        const slot=polyrhythmSlots[index];
        return control==='polyrhythmCircles' ? slot.enabledInDualMode ?? slot.enabled : slot.enabled;
    });
    return enabled.length ? enabled : modes.slice(0,1);
}
function polyrhythmControlLabel(control) {
    if (control==='polyrhythmCircles') return 'polyrhythm_circles';
    return experimentalSimulations.visible('polyrhythmCircles') ? 'polyrhythm_squares' : 'help_polyrhythm';
}
function updatePolyrhythmButtonUI() {
    for (const [control,button] of [['polyrhythm',dom.btnPolyrhythm],['polyrhythmCircles',dom.btnPolyrhythmCircles]]) {
        const symbol=button?.querySelector('svg');
        if (!symbol) continue;
        const active=matchesEvolutionControl(control);
        const enabled=enabledPolyrhythmCycle(control);
        const remembered=cycleMemory.entry(control,enabled[0]);
        const recordedCircle=control==='polyrhythmCircles' && armedSimulation==='polyrhythm' &&
            polyrhythmUnifiedBlockGroup(polyrhythmState?.presetIndex)==='circles';
        const index=active || recordedCircle ? polyrhythmIndex : enabled.includes(remembered) ? remembered : enabled[0];
        showPolyrhythmCycleIcon(symbol,index);
        button.classList.toggle('simulation-active',active);
        button.setAttribute('aria-pressed',String(active));
        button.title=getText(polyrhythmControlLabel(control))+' · '+getText('polyrhythm_preset_'+POLYRHYTHM_PRESETS[index].name);
        button.setAttribute('aria-label',button.title);
    }
}
function cyclePolyrhythmPreset(control='polyrhythm') {
    const active=matchesEvolutionControl(control);
    const enabled=enabledPolyrhythmCycle(control);
    const index=active ? nextEvolutionMode(polyrhythmIndex,['off',...enabled]) : enabled[0];
    if (active && index===polyrhythmIndex) return;
    if (index==='off') {
        armSimulation(null);
        window.logArtEvent('Polyrhythm Off','---');
    } else {
        if (armedSimulation!=='polyrhythm') armSimulation('polyrhythm');
        else if (!active) polyrhythmState=null;
        selectPolyrhythmSlot(index);
        window.logArtEvent('SIMULATION_RULES',getSimulationRecordingDetails());
    }
    updatePolyrhythmButtonUI();
}
function savePolyrhythmSettings(slots,index,blockGroups) {
    if (armedSimulation!=='polyrhythm' || isMacroLoaded || isMacroPlaying || isExecutingMacroCommand) return false;
    const control=activePolyrhythmControl();
    const cycle=validatePolyrhythmCycle(slots);
    polyrhythmBlockGroups=validatePolyrhythmBlockGroups(blockGroups);
    polyrhythmSlots=cycle;
    const enabled=enabledPolyrhythmCycle(control);
    const next=enabled.includes(index) ? index : enabled.includes(polyrhythmIndex) ? polyrhythmIndex : enabled[0];
    cycleMemory.clearPreview(control);
    const changed=selectPolyrhythmSlot(next);
    updatePolyrhythmButtonUI();
    rememberCurrentCycle();
    if (changed) window.logArtEvent('SIMULATION_RULES',getSimulationRecordingDetails());
    persistWorkspaceSettings(getWorkspaceSettings());
    settingsProfiles?.scheduleCapture();
    return true;
}
function validatePolyrhythmBoardState(value, size){
    const state=restorePolyrhythmState(value);
    if (state.n!==size) throw Error('Polyrhythm board size mismatch');
    return state;
}

function updateCymaticsButtonUI(){
    if(typeof dom==='undefined'||!dom.btnCymatics)return;
    if (refreshLayoutIcons()) return;
    const button=dom.btnCymatics, active=activeEvolutionControl()==='cymatics';
    const remembered=cycleMemory.entry('cymatics', resonanceCycle[0]);
    const version=active ? getCymaticsRules().resonanceVersion??CYMATICS_RESONANCE_MAPS.diagonal : resonanceCycle.includes(remembered)?remembered:resonanceCycle[0];
    const map=RESONANCE_MAPS.find(name=>CYMATICS_RESONANCE_MAPS[name]===version) ?? RESONANCE_MAPS[0];
    button.dataset.cymaticsMap=map;button.classList.toggle('simulation-active',active);
    const title=getText('tooltip_cymatics')+' — '+getText('cymatics_map_'+map);
    button.title=title;button.setAttribute('aria-label',title);button.setAttribute('aria-pressed',String(active));
    updateInkButtonUI();
}
function recordCymaticsSelection(){
    window.logArtEvent('SIMULATION_RULES',getSimulationRecordingDetails());
}
function cycleCymaticsMode(){
    if(isLifePlaying&&activeEvolutionControl()!=='cymatics')return;
    if(isMacroLoaded&&!isExecutingMacroCommand)stopMacro();
    const current=activeEvolutionControl()==='cymatics' ? getCymaticsRules().resonanceVersion : 'off';
    if(armedSimulation!=='cymatics')armSimulation('cymatics');
    const next=nextEvolutionMode(resonanceCycle.includes(current)?current:'off',['off', ...resonanceCycle]);
    if(next===current)return;
    const selected=selectCymaticsMap(getCymaticsRules(),next==='off'?resonanceCycle[0]:next,cymaticsFrequencies,cymaticsStrengths);
    const running=isLifePlaying;
    if(saveCymaticsSettings(selected.rules,selected.frequencies,selected.strengths)===false)return;
    if(next==='off'){
        armSimulation(null);
        window.logArtEvent('Cymatics Mode Changed',JSON.stringify({mode:'off',...getCymaticsSnapshot()}));
    }else if(!running)recordCymaticsSelection();
}
function getCymaticsRules(){return replayCymaticsRules??cymaticsRules;}
function getCymaticsSnapshot(){return {cymaticsVersion:1,rules:{...getCymaticsRules()},state:cymaticsState?.n===n?restoreCymaticsState(cymaticsState):createCymaticsState(n)};}
function restoreCymaticsSnapshot(value,{preservePreferences=false}={}){
    const snapshot=validateCymaticsSnapshot(value);
    if(armedSimulation!=='cymatics')armSimulation('cymatics');
    cymaticsState=snapshot.state;
    if(isMacroPlaying||isExecutingMacroCommand)replayCymaticsRules=snapshot.rules;
    else {
        replayCymaticsRules=null;
        if(!preservePreferences){
            cymaticsRules=snapshot.rules;
            cymaticsFrequencies=rememberCymaticsFrequency(cymaticsFrequencies,cymaticsRules);
            cymaticsStrengths=rememberCymaticsStrength(cymaticsStrengths,cymaticsRules);
        } else {
            // Retain Undo navigation between the two historically separate map groups.
            const empathy = [CYMATICS_RESONANCE_MAPS.circular, CYMATICS_RESONANCE_MAPS.cosmic];
            if (empathy.includes(cymaticsRules.resonanceVersion) !== empathy.includes(snapshot.rules.resonanceVersion)) {
                cymaticsRules=selectCymaticsMap(cymaticsRules,snapshot.rules.resonanceVersion??CYMATICS_RESONANCE_MAPS.diagonal,cymaticsFrequencies,cymaticsStrengths).rules;
            }
        }
    }
    updateCymaticsButtonUI();
}
function runCymaticsEvolution(context){
    const result=runCymaticsGeneration({...context,cymaticsRules:getCymaticsRules()},cymaticsState);
    cymaticsState=result.nextCymaticsState;return result.nextBoardState;
}
function saveCymaticsSettings(rules,frequencies,strengths){
    if(armedSimulation!=='cymatics'||isBreathing||isMacroLoaded||isMacroPlaying)return false;
    const normalized=validateCymaticsRules(rules),outgoing=frequencies===undefined?rememberCymaticsFrequency(cymaticsFrequencies,cymaticsRules):frequencies;
    const remembered=rememberCymaticsFrequency(outgoing,normalized);
    const outgoingStrengths=strengths===undefined?rememberCymaticsStrength(cymaticsStrengths,cymaticsRules):strengths,rememberedStrengths=rememberCymaticsStrength(outgoingStrengths,normalized);
    if (cymaticsState?.steps && normalized.heartFieldVersion && normalized.heartFieldVersion !== cymaticsRules.heartFieldVersion) {
        // Restart the formation, while retaining the phase and random stream.
        cymaticsState = { ...cymaticsState, heartStartStep: cymaticsState.steps };
    }
    cymaticsRules=normalized;cymaticsFrequencies=remembered;cymaticsStrengths=rememberedStrengths;replayCymaticsRules=null;
    updateCymaticsButtonUI();recordLiveSimulationRules('cymatics');persistWorkspaceSettings(getWorkspaceSettings());settingsProfiles?.scheduleCapture();return true;
}
function getCracksBrush() {
    return replayCracksBrush ?? {color:selectedColor ?? null,rainbow:isRainbowModeActive};
}
function restoreCracksBrush(source){
    const brush=validateCracksBrush(source);isRainbowModeActive=brush.rainbow;
    selectedColorIndex=brush.color===null?-1:palette().indexOf(brush.color);
    selectedColor=selectedColorIndex<0?null:palette()[selectedColorIndex];
    lastCracksBrushKey=JSON.stringify(getCracksBrush());
    updateColorPickerButtonUI();updateGlowEffect();
}
function getCracksMaterial() {
    return validateCracksMaterial(replayCracksMaterial ?? contourRules.material);
}
function getCracksGrowth() {
    return validateCracksGrowth(replayCracksGrowth ?? contourRules.growth);
}
function saveCracksSettings(material, growth = getCracksGrowth()) {
    if (armedSimulation !== 'contour' || contourMode !== 'cracks' || isBreathing || isMacroLoaded || isMacroPlaying) return false;
    const next = validateCracksMaterial(material);
    const nextGrowth = validateCracksGrowth(growth);
    const areaChanged = (getCracksGrowth().area ?? 'all') !== (nextGrowth.area ?? 'all');
    const commit = () => {
        replayCracksMaterial = null; replayCracksGrowth = null; replayCracksBrush = null;
        contourRules = { ...contourRules, material:next, growth:nextGrowth, lineColor:'brush' };
        if (JSON.stringify(nextGrowth) === JSON.stringify(DEFAULT_CRACKS_GROWTH)) delete contourRules.growth;
        if (next.enabled === DEFAULT_CRACKS_MATERIAL.enabled && next.strength === DEFAULT_CRACKS_MATERIAL.strength) delete contourRules.material;
        cracksState = cracksState ? { ...restoreCracksState(cracksState), version:3, pendingSeed:cracksState.pendingSeed ?? null } : createCracksState(n);
        if (areaChanged && cracksState) cracksState = { ...cracksState, roots:0, tips:[], pendingSeed:null };
        cracksState = prepareCracksResume({ n, currentBoardState:boardState, currentPalette:palette(), originalPalette:C.PALETTES[activePaletteIndex].originalColors, cracksBrush:getCracksBrush(), contourRules:{ ...contourRules, material:next } }, cracksState);
    };
    // Saved Cracks preferences belong to the profile, not drawing history.
    commit();
    updateContourButtonUI();
    recordLiveSimulationRules('contour');
    persistWorkspaceSettings(getWorkspaceSettings());
    settingsProfiles?.scheduleCapture();
    return true;
}
function getContourSnapshot() {
    return { mode: contourMode, rules: { ...contourRules, ...(contourMode==='cracks'?{lineColor:'brush'}:{}) }, ...(contourMode === 'cracks' ? { material: getCracksMaterial(), growth:getCracksGrowth(), brush:getCracksBrush() } : {}), cracksState: cracksState?.n === n ? restoreCracksState(cracksState) : null };
}
function validateContourSnapshot(value) {
    if (!value || !['contours','cracks'].includes(value.mode) || !value.rules ||
        !Number.isFinite(value.rules.sensitivity) || value.rules.sensitivity<0 || value.rules.sensitivity>100 ||
        !CONTOUR_LINE_COLORS.includes(value.rules.lineColor)) throw new Error('Invalid contour state');
    if (value.cracksState) restoreCracksState(value.cracksState);
    if (value.brush) validateCracksBrush(value.brush);
    if (value.material) validateCracksMaterial(value.material);
    if (value.growth) validateCracksGrowth(value.growth);
    if (value.rules.growth) validateCracksGrowth(value.rules.growth);
    if (value.rules.material) validateCracksMaterial(value.rules.material);
}
function restoreContourSnapshot(value, { preservePreferences = false } = {}) {
    validateContourSnapshot(value);
    if (armedSimulation !== 'contour') armSimulation('contour');
    contourMode = value.mode;
    const preferenceMaterial = contourRules.material;
    const preferenceLineColor = contourRules.lineColor;
    const preferenceGrowth = contourRules.growth;
    contourRules = { ...value.rules };
    if (isMacroPlaying || isExecutingMacroCommand) {
        if (preferenceMaterial) contourRules.material = preferenceMaterial;
        else delete contourRules.material;
        if (preferenceGrowth) contourRules.growth = preferenceGrowth; else delete contourRules.growth;
        replayCracksGrowth = validateCracksGrowth(value.growth ?? value.rules.growth);
        replayCracksBrush = validateCracksBrush(value.brush ?? value.rules.brush);
        replayCracksMaterial = value.material ?? { enabled:false, strength:80 };
    } else {
        replayCracksMaterial = null; replayCracksGrowth = null; replayCracksBrush = null;
        if (preservePreferences) {
            if (preferenceMaterial) contourRules.material = validateCracksMaterial(preferenceMaterial);
            else delete contourRules.material;
            contourRules.lineColor = preferenceLineColor;
            if (preferenceGrowth) contourRules.growth = validateCracksGrowth(preferenceGrowth); else delete contourRules.growth;
        } else if (value.material && JSON.stringify(validateCracksMaterial(contourRules.material)) !== JSON.stringify(value.material)) contourRules.material = validateCracksMaterial(value.material);
    }
    if (!preservePreferences && !isMacroPlaying && !isExecutingMacroCommand && value.growth) {
        const growth = validateCracksGrowth(value.growth);
        if (JSON.stringify(growth) === JSON.stringify(DEFAULT_CRACKS_GROWTH)) delete contourRules.growth; else contourRules.growth = growth;
    }
    cracksState = value.cracksState ? restoreCracksState(value.cracksState) : null;
    // Drawing history retains current preferences. Old tips from another area
    // must not exhaust the nucleus budget before growth reaches the new area.
    if (preservePreferences && contourMode==='cracks' && cracksState?.version>=3 &&
        (preferenceGrowth?.area ?? 'all') !== ((value.growth ?? value.rules.growth)?.area ?? 'all')) {
        cracksState = { ...cracksState, roots:0, tips:[], pendingSeed:null };
    }
    if(!preservePreferences&&!isMacroPlaying&&!isExecutingMacroCommand&&value.brush)restoreCracksBrush(value.brush);
    updateContourButtonUI();
}
function getContourRecordingRules() {
    return contourMode === 'cracks' ? { ...contourRules, lineColor:'brush', material: getCracksMaterial(), growth:getCracksGrowth(), brush:getCracksBrush(), mode: 'cracks', cracksState: cracksState?.n === n ? restoreCracksState(cracksState) : createCracksState(n) } : { ...contourRules };
}
function runContourEvolution(context) {
    if (contourMode !== 'cracks') return Simulations.runContourGeneration(context);
    const result = runCracksGeneration({ ...context, originalPalette:C.PALETTES[activePaletteIndex].originalColors, cracksBrush:getCracksBrush(), contourRules: { ...context.contourRules, lineColor:'brush', material: getCracksMaterial(), growth:getCracksGrowth() } }, cracksState);
    cracksState = result.nextCracksState;
    return result.nextBoardState;
}
function updateContourButtonUI() {
    const active = armedSimulation === 'contour' && contourMode === 'cracks';
    dom.btnContour.classList.toggle('simulation-active', active);
    dom.btnContour.classList.toggle('cracks-active', true);
    const area = active ? (getCracksGrowth().area ?? 'all') : (typeof cycleMemory!=='undefined'?cycleMemory.entry('contour'):undefined)??'all';
    dom.btnContour.dataset.cracksArea = area;
    dom.btnContour.querySelector('.cracks-area-mark')?.setAttribute('opacity', area==='dead' ? '1' : '0');
    const title = getText('tooltip_cracks');
    dom.btnContour.title = title;
    dom.btnContour.setAttribute('aria-label', title + (active ? ' · ' + getText('cracks_area_' + area) : ''));
    dom.btnContour.setAttribute('aria-pressed', String(active));
    if (dom.btnContoursAction) { dom.btnContoursAction.title = getText('tooltip_contour'); dom.btnContoursAction.setAttribute('aria-label', getText('tooltip_contour')); }
}
// New human control: Cracks is a standalone simulation. Legacy engines/modes
// below remain available to old project snapshots and recorded commands.
function toggleCracksSimulation() {
    if (isMacroLoaded && !isExecutingMacroCommand) stopMacro();
    const active = armedSimulation === 'contour' && contourMode === 'cracks';
    const current = active ? (getCracksGrowth().area ?? 'all') : 'off';
    const next = nextEvolutionMode(current, ['off', 'all', 'dead']);
    if (next === 'off') {
        armSimulation(null);
        window.logArtEvent('Cracks Mode Changed', JSON.stringify({version:1,mode:'off'}));
        updateContourButtonUI();
        return;
    }
    const resume = !active && isLifePlaying;
    if (resume) pauseLife();
    if (!active) {
        if (armedSimulation === 'contour') armSimulation(null);
        armSimulation('contour');
    }
    if ((getCracksGrowth().area ?? 'all') !== next) {
        saveCracksSettings(getCracksMaterial(), { ...getCracksGrowth(), area:next });
    }
    updateContourButtonUI();
    // Live area changes already record their effective rules in Save. Paused
    // selection uses the same context command as Resonance, without painting.
    if (!isLifePlaying) window.logArtEvent('SIMULATION_RULES', getSimulationRecordingDetails());
    if (resume) togglePlayPauseLife();
}

function applyContoursOnce(rules = contourActionRules) {
    if (isMacroLoaded && !isExecutingMacroCommand) return;
    const effective = validateContourActionRules(rules);
    finishBrushGesture();
    windPainter?.stop();
    // Finish the previous run first, so this is one separate Undo action.
    if (isLifePlaying) pauseLife();
    performAction(() => {
        window.logArtEvent('CONTOUR_APPLY', JSON.stringify({version:1,rules:effective}));
        boardState = Simulations.runContourGeneration({n,currentBoardState:boardState,currentPalette:palette(),originalPalette:C.PALETTES[activePaletteIndex].originalColors,contourRules:effective});
        if (armedSimulation === 'dla') syncDlaCrystalState();
    });
    renderToScreen(null);
}

function cycleContourMode() {
    if (armedSimulation !== 'contour') { armSimulation('contour'); return; }
    if (contourMode === 'cracks') {
        contourMode = 'contours'; cracksState = null;
    } else if (isLifePlaying) {
        contourMode = 'cracks'; cracksState = isMacroPlaying || isExecutingMacroCommand ? createCracksState(n) : createCracksSession(n);
    } else { armSimulation(null); updateContourButtonUI(); return; }
    updateContourButtonUI();
    recordLiveSimulationRules('contour');
}

function nextEvolutionMode(current, sequence) {
    let index = (sequence.indexOf(current) + 1) % sequence.length;
    if (isLifePlaying && sequence[index] === 'off') index = (index + 1) % sequence.length;
    return sequence[index];
}

function cycleBrightnessEvoMode() {
    // שומרים את המצב הקודם כדי שנוכל להשוות
    const oldMode = brightnessEvoMode;

    const sequence = ['off', 'brightness', 'contrast'];
    brightnessEvoMode = nextEvolutionMode(brightnessEvoMode, sequence);
    
    window.logArtEvent('Brightness Evo Mode Changed', brightnessEvoMode);

    // תנאי 1: אם עברנו ממצב "כבוי" למצב "דלוק" (בהירות)
    // זו הפעם היחידה שאנחנו צריכים לחמש את הסימולציה
    if (oldMode === 'off' && brightnessEvoMode !== 'off') {
        armSimulation('brightnessEvo');
    } 
    // תנאי 2: אם עברנו ממצב "דלוק" כלשהו למצב "כבוי"
    else if (oldMode !== 'off' && brightnessEvoMode === 'off') {
        armSimulation(null); // מבטלים את החימוש
    }
    // במקרה האחר (מעבר בין 'בהירות' ל'קונטרסט'), אנחנו לא עושים כלום.
    // הסימולציה כבר חמושה ואין צורך לגעת בה.

    // בכל מקרה, נעדכן את המראה של הכפתור
    updateBrightnessEvoButtonUI();
}


function updateErosionButtonUI() {
    dom.btnErosion.classList.toggle('simulation-active', armedSimulation === 'erosion');
    dom.btnErosion.setAttribute('aria-pressed', String(armedSimulation === 'erosion'));
    const displayMode=armedSimulation==='erosion'?erosionRules.mode:typeof cycleMemory!=='undefined'?cycleMemory.entry('erosion'):undefined;
    const channels = !displayMode || displayMode === 'channels';
    const solid = displayMode === 'channels-solid';
    document.getElementById('iconErosionLegacy').style.display = channels || solid ? 'none' : 'block';
    document.getElementById('iconErosionChannels').style.display = channels ? 'block' : 'none';
    document.getElementById('iconErosionSolid').style.display = solid ? 'block' : 'none';
    dom.btnErosion.title = `${getText('tooltip_erosion')}: ${getText(armedSimulation === 'erosion'
        ? (solid ? 'erosion_solid' : channels ? 'erosion_channels' : 'erosion_legacy') : 'erosion_off')}`;
    dom.btnErosion.setAttribute('aria-label', dom.btnErosion.title);
}

function cycleErosionMode() {
    if (isLifePlaying && armedSimulation !== 'erosion') return;
    const modes = ['off', 'channels', 'channels-solid', 'legacy'];
    const current = armedSimulation === 'erosion' ? erosionRules.mode : 'off';
    const next = nextEvolutionMode(current, modes);
    if (next === 'off') {
        pauseLife();
        armSimulation(null);
    } else {
        if (armedSimulation !== 'erosion') armSimulation('erosion');
        erosionRules.mode = next;
    }
    updateErosionButtonUI();
    window.logArtEvent('Erosion Mode Changed', next === 'off' ? 'off' : JSON.stringify(getErosionRecordingRules()));
}

function updateDlaButtonUI() {
    const displayMode=(typeof cycleMemory!=='undefined'&&armedSimulation!=='dla'?cycleMemory.entry('dla'):undefined)??dlaMode;
    dom.btnDla.classList.remove('mode-genetics', 'mode-no-genetics');
    if (displayMode === 'genetics') {
        dom.btnDla.classList.add('mode-genetics');
    } else if (displayMode === 'no-genetics') {
        dom.btnDla.classList.add('mode-no-genetics');
    }
}


function cycleDlaMode() {
    const oldMode = dlaMode;

    const sequence = ['off', 'genetics', 'no-genetics'];
    dlaMode = nextEvolutionMode(dlaMode, sequence);
    
    window.logArtEvent('DLA Mode Changed', dlaMode);

    if (oldMode === 'off' && dlaMode !== 'off') {
        armSimulation('dla');
    } else if (oldMode !== 'off' && dlaMode === 'off') {
        if (armedSimulation === 'dla') {
            armSimulation(null);
        }
    }
    
    updateDlaButtonUI();
}


function logIslandsSessionStart() {
    window.logArtEvent('ISLANDS_INIT', JSON.stringify({
        recordingVersion: 2, ...islandsSession
    }));
    // Keep the initial random cursor when undoing the first step/run.
    historyRecipeCursor = artRecipeLog.length;
}

// --- NEW: Gravitational Sort UI and Cycling ---
function restoreGravityRules(rules) {
    const direction = rules.direction ?? gsMode;
    if (armedSimulation !== 'gravitationalSort') armSimulation('gravitationalSort', {gravityEntry:direction});
    gsMode = direction;
    const activeRules = getActiveGravityRules();
    delete activeRules.polygonFlowPhase;
    delete activeRules.lineStrength;
    Object.assign(activeRules, rules);
    if (LINE_GRAVITY_MODES.includes(direction) && rules.lineStrength === undefined) {
        // Older Gravity recipes stored the shared slider even though line modes always used 60%.
        activeRules.lineStrength = LEGACY_LINE_GRAVITY_STRENGTH;
    }
    updateGravitationalSortButtonUI();
}

function updateGravitationalSortButtonUI() {
    if (refreshLayoutIcons()) return;
    const active = activeEvolutionControl() === 'gravitationalSort';
    const remembered = typeof cycleMemory !== 'undefined' ? cycleMemory.entry('gravitationalSort', gravityCycle[0]) : undefined;
    const mode = active ? gsMode : gravityCycle.includes(remembered) ? remembered : gravityCycle[0];
    dom.btnGravitationalSort.classList.remove(...GRAVITY_DIRECTIONS.map(direction => 'mode-' + direction), 'simulation-active');
    if (mode !== 'off') dom.btnGravitationalSort.classList.add('mode-' + mode);
    if (active) dom.btnGravitationalSort.classList.add('simulation-active');
    updateSpiralButtonUI();
}

function cycleGravitationalSortMode(direction) {
    const current = activeEvolutionControl() === 'gravitationalSort' ? gsMode : 'off';
    const next = direction ?? nextGravityMode(current, gravityCycle, isLifePlaying);
    if (next === current) return;
    window.logArtEvent('Gravitational Sort Mode', next);
    if (next === 'off') {
        if (armedSimulation === 'gravitationalSort') armSimulation(null);
    } else {
        if (armedSimulation !== 'gravitationalSort') armSimulation('gravitationalSort', {gravityEntry:next});
        delete gravitationalSortRules.polygonFlowPhase;
        delete gravitationalSortRules.lineStrength;
        gsMode = gravitationalSortRules.direction = next;
        if (LINE_GRAVITY_MODES.includes(next)) recordLiveSimulationRules('gravitationalSort');
    }
    gsMode = next;
    updateGravitationalSortButtonUI();
}
// --- END: Gravitational Sort Functions ---



// --- NEW: Breathe Simulation UI and Cycling ---
function updateIslandsButtonUI() {
    const active = armedSimulation === 'islands';
    dom.btnIslands.classList.toggle('simulation-active', active);
    const mode=active?islandsSession?.mode:typeof cycleMemory!=='undefined'?cycleMemory.entry('islands'):undefined;
    const proximity=mode==='proximity',oil=mode==='oil';
    dom.btnIslands.classList.toggle('mode-oil',oil);
    dom.btnIslands.classList.toggle('mode-proximity', proximity);
    dom.btnIslands.title = getText(oil?'tooltip_islands_oil':proximity ? 'tooltip_islands_proximity' : 'tooltip_islands');
    dom.btnIslands.setAttribute('aria-label', dom.btnIslands.title);
    dom.btnIslands.setAttribute('aria-pressed', String(active));
}

function setManualIslandsMode(mode) {
    const {oilRules: previousOilRules, ...session} = islandsSession;
    islandsSession = restoreIslandsSession({...session,
        islandsVersion:mode==='oil'?3:mode==='proximity'?2:1,mode,
        ...(mode==='oil'?{oilRules}:{})});
}

function cycleIslandsMode() {
    if (isLifePlaying && armedSimulation !== 'islands') return;
    if (isMacroLoaded && !isExecutingMacroCommand) stopMacro();
    const current = armedSimulation === 'islands' ? islandsSession?.mode || 'classic' : 'off';
    const next = current==='proximity'?'classic':nextEvolutionMode(current, ['off', 'classic', 'oil']);
    if (next === 'off') {
        armSimulation(null);
    } else if (current === 'off') {
        armSimulation('islands');
    } else {
        // Live cycling keeps the board, activity, generation count and random cursor.
        setManualIslandsMode(next);
    }
    updateIslandsButtonUI();
    window.logArtEvent('Islands Mode Changed', JSON.stringify(next === 'off' ? { mode: next }
        : { ...islandsSession, mode: next }));
}

function updateBreatheEvoButtonUI() {
    updateIslandsButtonUI();
    const modes = ['solo', 'group', 'random-cell', 'random-color'];
    const icons = ['iconBreatheSolo', 'iconBreatheGroup', 'iconBreatheRandomCell', 'iconBreatheRandomColor'];
    const selectedMode = armedSimulation === 'breathe' ? breatheEvoMode : (typeof cycleMemory!=='undefined'?cycleMemory.entry('breathe'):undefined)??'off';
    dom.btnShowBreatheMenu.classList.remove(...modes.map(mode => 'mode-' + mode), 'simulation-active');
    modes.forEach((mode, index) => {
        document.getElementById(icons[index]).style.display = mode === selectedMode || (selectedMode === 'off' && index === 0) ? 'block' : 'none';
    });
    if (modes.includes(selectedMode)) dom.btnShowBreatheMenu.classList.add('mode-' + selectedMode);
    if (armedSimulation === 'breathe') dom.btnShowBreatheMenu.classList.add('simulation-active');
    dom.btnShowBreatheMenu.title = getText('tooltip_breathe');
    dom.btnShowBreatheMenu.setAttribute('aria-label', dom.btnShowBreatheMenu.title);
}

function cycleBreatheEvoMode() {
    if (isLifePlaying && armedSimulation !== 'breathe') return;
    if (isLifePlaying) pauseLife();
    const currentMode = armedSimulation === 'breathe' ? breatheEvoMode : 'off';
    const sequence = ['off', 'solo', 'group', 'random-cell', 'random-color'];
    const nextMode = sequence[(sequence.indexOf(currentMode) + 1) % sequence.length];
    if (nextMode === 'off') {
        armSimulation(null);
    } else {
        if (armedSimulation !== 'breathe') armSimulation('breathe');
        breatheEvoMode = nextMode;
    }
    updateBreatheEvoButtonUI();
}
// --- END: New Breathe Functions ---

// --- NEW: Spiral UI and Cycling ---
function updateSpiralButtonUI() {
    if (refreshLayoutIcons()) return;
    const active = activeEvolutionControl() === 'spiral';
    const modes = effectiveGeometricFlowCycle();
    const saved = typeof cycleMemory !== 'undefined' ? cycleMemory.entry('spiral', modes[0]) : undefined;
    const displayMode = active ? currentCycleMode('spiral') : modes.includes(saved) ? saved : modes[0];
    for (const name of dom.btnSpiral.classList) {
        if (name.startsWith('mode-')) {
            dom.btnSpiral.classList.remove(name);
            break;
        }
    }
    dom.btnSpiral.classList.remove('simulation-active');
    const modeLabel = { left: 'spiral_left', pinwheel: 'spiral_b', turbine2: 'spiral_turbine2', black_hole: 'spiral_black_hole', pulse_sparks: 'spiral_pulse_sparks' }[displayMode];
    dom.btnSpiral.title = modeLabel
        ? `${getText('tooltip_spiral')}: ${getText(modeLabel)}`
        : getText('tooltip_spiral');
    dom.btnSpiral.setAttribute('aria-label', dom.btnSpiral.title);

    if (displayMode !== 'off') {
        dom.btnSpiral.classList.add('mode-' + displayMode);
        if (active) {
             dom.btnSpiral.classList.add('simulation-active');
        }
    }
    if (typeof updateInkButtonUI === 'function') updateInkButtonUI();
}


function selectGeometricFlowMode(mode) {
    const fromGravity = armedSimulation === 'gravitationalSort' && isGeometricGravityMode(gsMode);
    if (mode === 'off' && fromGravity) {
        selectVorticesMode('off');
        return;
    }
    const resume = isLifePlaying && (fromGravity || isGeometricGravityMode(mode));
    if (resume) pauseLife();
    if (GEOMETRIC_FLOW_MOVED_MODES.includes(mode)) {
        selectVorticesMode(mode);
    } else if (mode === 'pinwheel') {
        if (armedSimulation !== 'gravitationalSort') armSimulation('gravitationalSort', { gravityEntry: mode });
        restoreCycleMode('gravitationalSort', mode);
        window.logArtEvent('Gravitational Sort Mode', mode);
        updateGravitationalSortButtonUI();
    } else {
        spiralMode = mode;
        if (mode !== 'off') {
            if (armedSimulation !== 'spiral') armSimulation('spiral', { spiralEntry: mode });
            spiralRules.tornadoVersion = 3;
            spiralRules.tornadoFrame = 0;
            spiralRules.method = mode;
            restorePolygonFlowPhase(spiralRules);
        } else if (armedSimulation === 'spiral') {
            armSimulation(null);
        }
        window.logArtEvent('Spiral Mode Changed', mode);
    }
    updateSpiralButtonUI();
    if (resume) togglePlayPauseLife();
}

function cycleSpiralMode() {
    const current = activeEvolutionControl() === 'spiral'
        ? armedSimulation === 'gravitationalSort' ? gsMode : currentPolygonFlowMode(spiralMode)
        : 'off';
    const next = nextGeometricFlowMode(current, effectiveGeometricFlowCycle(), isLifePlaying);
    if (next !== current) selectGeometricFlowMode(next);
}
// --- END: Spiral Functions ---

// --- NEW: Magnet Button Functions ---

function updateMagnetButtonUI() {
    const selectedMode=(typeof cycleMemory!=='undefined'&&armedSimulation!=='magnet'?cycleMemory.entry('magnet'):undefined)??magnetMode;
    const displayMode=selectedMode==='off'?MAGNET_CYCLE[1]:selectedMode;
    if (!dom.btnMagnetModes) return;
    // הוספנו לניקוי את time_magnet ואת expand!
    dom.btnMagnetModes.classList.remove('mode-magnet', 'mode-cosmic_magnet', 'mode-time_magnet', 'mode-expand', 'mode-field_magnet', 'mode-field_cosmic_magnet', 'simulation-active');
    
    dom.btnMagnetModes.title=getText('magnet_method_'+displayMode);
    dom.btnMagnetModes.setAttribute('aria-label',dom.btnMagnetModes.title);
    if (displayMode !== 'off') {
        dom.btnMagnetModes.classList.add('mode-' + displayMode);
        if (armedSimulation === 'magnet') {
             dom.btnMagnetModes.classList.add('simulation-active');
        }
    }
}


function selectMagnetMode(method) {
    magnetMode=method;magnetRules.method=method;
}

function cycleMagnetMode() {
    const oldMode = magnetMode;
    const sequence = MAGNET_CYCLE;
    magnetMode = sequence.includes(magnetMode)?nextEvolutionMode(magnetMode, sequence):sequence[1];

    if (magnetMode !== 'off') {
        selectMagnetMode(magnetMode);
    }
    
    window.logArtEvent('Magnet Mode Changed', magnetMode);



    if (oldMode === 'off' && magnetMode !== 'off') {
        armSimulation('magnet');
    } else if (oldMode !== 'off' && magnetMode === 'off') {
        if (armedSimulation === 'magnet') {
            armSimulation(null);
        }
    }
    
    updateMagnetButtonUI();
    if(magnetMode!=='off')recordLiveSimulationRules('magnet');
}
// --- END: Magnet Button Functions ---



      function selectKaleidoscope() {
          symmetryMode = 'kaleidoscope';
          updateSymmetryUI();
          settingsProfiles?.scheduleCapture();
      }

      function cycleSymmetryMode() {
          const currentIndex = C.SYMMETRY_MODES.indexOf(symmetryMode);
          symmetryMode = C.SYMMETRY_MODES[(currentIndex + 1) % C.SYMMETRY_MODES.length];
          updateSymmetryUI();
      }


// --- NEW: Sort UI Updater ---
function updateSortButtonUI() {
    if (!dom.sortIconGroup) return;
    const modeIndex = SORT_MODES.findIndex(m => m.method === currentSortMethod);
    if (modeIndex !== -1) {
        currentSortIndex = modeIndex;
        dom.sortIconGroup.innerHTML = SORT_MODES[currentSortIndex].icon;
    }
}
// -----------------------------

function cycleSortMethod() {
    selectSortMethod(nextSortMethod(currentSortMethod, sortCycleMethods));
}

function selectSortMethod(nextMethod) {
    if (nextMethod === currentSortMethod) { updateSortButtonUI(); return; }
    // 1. עוצרים לולאות ציור כפולות כדי לשחרר את המעבד
    if (animationLoopId) {
        cancelAnimationFrame(animationLoopId);
        animationLoopId = null;
    }

    // 2. הסרנו את העטיפה של performAction כדי למנוע דליפת זיכרון מפלצתית!
    currentSortIndex = SORT_MODES.findIndex(mode => mode.method === nextMethod);
    const nextMode = SORT_MODES[currentSortIndex];
    
    if (dom.sortIconGroup) {
        dom.sortIconGroup.innerHTML = nextMode.icon;
    }
    
    applySortMethod(nextMode.method);
    
    // The remap keeps RGB colors unchanged. Preserve the live Polyrhythm
    // transition when the new rank order does not affect its motion.
    if (!(isLifePlaying && armedSimulation==='polyrhythm' && !polyrhythmState?.paletteMean)) {
        renderToScreen(null);
    }
}
// --- Art Logger: Export Functionality ---


async function resetArtRecipeLog() {
    // Use the existing macro save flow before replacing the journey.
    if (!await saveArtRecipeFile(createArtRecipeFile('backup_'))) return;
    const resumeIslands = armedSimulation === 'islands' && isLifePlaying;
    if (resumeIslands) pauseLife();
    artRecipeLog = [];
    historyRecipeCursor = 0;
    logCurrentStateAsInit();
    if (armedSimulation === 'islands') logIslandsSessionStart();
    if (resumeIslands) togglePlayPauseLife();
    modals.closeModalSlowly();
}

function createArtRecipeFile(prefix = '') {
    const exportedLog = [...artRecipeLog];
    // Export can happen while a front is still moving. Terminate the copy at
    // this instant without stopping or otherwise changing the live drawing.
    if (windBatch) {
        const now = new Date();
        const timestamp = now.toTimeString().split(' ')[0] + '.' + String(now.getMilliseconds()).padStart(3, '0');
        exportedLog.push(`[${timestamp}] WIND_END -> ${JSON.stringify({ windVersion: 1,
            batch: windBatch.id, elapsed: Math.max(0, performance.now() - windBatch.time), reason: 'stop' })}`);
    }
    if ((armedSimulation === 'islands' || armedSimulation === 'cymatics' || armedSimulation === 'polyrhythm' || armedSimulation === 'ink' || armedSimulation === 'oil' || armedSimulation === 'network' || armedSimulation === 'pulseSparks' || armedSimulation === 'tree' || armedSimulation === 'fibonacci' || (armedSimulation === 'contour' && contourMode === 'cracks')) && isLifePlaying) {
        const now = new Date();
        const timestamp = now.toTimeString().split(' ')[0] + '.' + String(now.getMilliseconds()).padStart(3, '0');
        exportedLog.push(`[${timestamp}] [GEN:${currentGenerationCount}] PAUSE -> ---`);
    }
    // 1. חיפוש הפלטה ההתחלתית
    let paletteName = "Unknown";
    try {
        // Startup settings can be logged before the initial board snapshot.
        const initLog = artRecipeLog.find(line => line.includes('INIT_STATE -> '));
        const match = initLog?.match(/INIT_STATE -> (.*)/);
        if (match) {
            const initState = JSON.parse(match[1]);
            const palIndex = initState.pal;
            // שולפים את השם של הפלטה מהמאגר
            if (C.PALETTES[palIndex]) {
                paletteName = C.PALETTES[palIndex].name;
            }
        }
    } catch (e) {
        console.error("Could not extract palette name for file:", e);
    }

    // 2. ניקוי השם מרווחים ותווים לא חוקיים כדי שמערכת ההפעלה לא תעשה בעיות
    const cleanPaletteName = paletteName.replace(/\s+/g, '_').replace(/[<>:"/\\|?*]/g, '');

    // 3. ספירת מספר השורות/פקודות
    const linesCount = exportedLog.length;

    // 4. הרכבת השם החדש בדיוק בתבנית שביקשת!
    const fileName = `${prefix}Intuition_Path_${cleanPaletteName}_${linesCount}.txt`;

    return new File([exportedLog.join('\n')], fileName, { type: 'text/plain' });
}

// Capture live simulation progress without pausing or changing the original log.
function createStudioRecipeFile() {
    const file = createArtRecipeFile();
    if (!isLifePlaying || !armedSimulation || armedSimulation === 'islands' || armedSimulation === 'cymatics' || armedSimulation === 'polyrhythm' || armedSimulation === 'ink' || armedSimulation === 'oil' || armedSimulation === 'network' || armedSimulation === 'pulseSparks' || armedSimulation === 'tree' || armedSimulation === 'fibonacci') return file;
    const now = new Date();
    const timestamp = now.toTimeString().split(' ')[0] + '.' + String(now.getMilliseconds()).padStart(3, '0');
    const generation = armedSimulation === 'breathe' ? '' : ` [GEN:${currentGenerationCount}]`;
    return new File([file, `\n[${timestamp}]${generation} PAUSE -> ---`], file.name, { type: 'text/plain' });
}

async function saveArtRecipeFile(file) {
    const fileName = file.name;
    const shareData = { files: [file], title: fileName.replace(/\.txt$/, '') };
    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        try {
            await navigator.share(shareData);
        } catch (err) {
            if (err.name === 'AbortError') return false;
            if (err.name !== 'AbortError') {
                console.error('Macro share API error:', err);
                triggerDownload(file);
            }
        }
    } else {
        triggerDownload(file);
    }
    return true;
}

async function exportArtRecipeLog() {
    if (artRecipeLog.length === 0) {
        modals.showSaveStatus('saveModal_logEmpty', true);
        return;
    }

    const file = createArtRecipeFile();
    await saveArtRecipeFile(file);
    modals.closeModal();
}

      
      // ==========================================
// ====== MACRO REPLAY ENGINE (POC) =========
// ==========================================

// History logging records preferences and continuation runtime, never the artwork tile array.
function getHistorySettings(state) {
    return { n: state.n, activePaletteIndex: state.activePaletteIndex,
        separatorPx: state.separatorPx, currentSortMethod: state.currentSortMethod,
        ...(state.evolutionTuning ? { evolutionTuning: state.evolutionTuning, brightnessEvoMode: state.brightnessEvoMode,
            breatheEvoMode: state.breatheEvoMode, dlaMode: state.dlaMode,
            ...(state.tuningSimulation ? { tuningSimulation: state.tuningSimulation } : {}) } : {}),
        ...(['left','a'].includes(state.spiralMethod) ? {spiralMethod:state.spiralMethod} : {}),
        ...(state.spiralMethod === 'tornado' ? {tornadoState:{version:state.tornadoVersion ?? 1,frame:state.tornadoFrame ?? 0}} : {}),
        ...(state.pulseSnapshot ? {pulseSnapshot:state.pulseSnapshot} : {}),
        ...(state.pulseFlowState ? {pulseFlowState:state.pulseFlowState} : {}),
        ...(state.polygonFlowPhase !== undefined ? {polygonFlowState:{method:state.spiralMethod,phase:state.polygonFlowPhase}} : {}),
        ...(state.islandsState ? { islandsState: state.islandsState } : {}),
        ...(state.polyrhythmState ? {polyrhythmState:state.polyrhythmState} : {}),
        ...(state.cymaticsState ? {cymaticsState:state.cymaticsState} : {}),
        ...(state.inkState ? {inkState:state.inkState} : {}),
        ...(state.oilState ? {oilState:state.oilState} : {}),
        ...(state.networkState ? {networkState:state.networkState} : {}),
        ...(state.treeState ? {treeState:state.treeState} : {}),
        ...(state.fibonacciState ? {fibonacciState:state.fibonacciState} : {}),
        ...(state.gravityRules ? { gravityRules: { ...state.gravityRules } } : {}),
        ...(state.contourState ? { contourState: state.contourState } : {}) };
}

function validateGravitySnapshot(rules) {
    if (!rules || !GRAVITY_DIRECTIONS.includes(rules.direction) ||
        !Number.isFinite(rules.strength) || rules.strength < 0 || rules.strength > 1) throw new Error('Invalid gravity rules');
    if (rules.lineStrength !== undefined && (!LINE_GRAVITY_MODES.includes(rules.direction) ||
        !Number.isFinite(rules.lineStrength) || rules.lineStrength < 0 || rules.lineStrength > 1)) {
        throw new Error('Invalid line gravity strength');
    }
    if (rules.polygonFlowPhase !== undefined && (!LINE_GRAVITY_MODES.includes(rules.direction) ||
        normalizePolygonFlowPhase(rules.polygonFlowPhase, rules.direction) !== rules.polygonFlowPhase)) {
        throw new Error('Invalid line gravity checkpoint');
    }
}

function validateHistorySettings(settings) {
    if (settings?.polyrhythmState) validatePolyrhythmBoardState(settings.polyrhythmState,settings.n);
    if(settings?.pulseSnapshot&&validatePulseSnapshot(settings.pulseSnapshot).state.n!==settings.n)throw Error('Pulse board size mismatch');
    if (settings?.pulseFlowState && restorePulseState(settings.pulseFlowState).n !== settings.n) throw Error('Pulse board size mismatch');
    if (settings?.spiralMethod && !['left','a'].includes(settings.spiralMethod)) throw new Error('Invalid Vortices spiral method');
    if (settings?.tornadoState && (![1,2,3].includes(settings.tornadoState.version) || !Number.isSafeInteger(settings.tornadoState.frame) || settings.tornadoState.frame < 0)) throw new Error('Invalid Tornado checkpoint');
    if (settings?.polygonFlowState) {
        const {method,phase}=settings.polygonFlowState;
        if (!POLYGON_CIRCULATION_MODES.includes(method) || normalizePolygonFlowPhase(phase, method) !== phase) throw new Error('Invalid Geometric Flow checkpoint');
    }
    if (settings?.gravityRules) validateGravitySnapshot(settings.gravityRules);
    if (settings?.evolutionTuning) validateEvolutionTuning(settings.evolutionTuning);
    if (settings?.islandsState) restoreIslandsSession(settings.islandsState);
    if(settings?.cymaticsState){const c=validateCymaticsSnapshot(settings.cymaticsState);if(c.state.n!==settings.n)throw new Error('Cymatics board size mismatch');}
    if(settings?.inkState){const ink=validateInkSnapshot(settings.inkState);if(ink.state.n!==settings.n)throw new Error('Ink board size mismatch');}
    if(settings?.oilState){const oil=validateOilSnapshot(settings.oilState);if(oil.state.n!==settings.n)throw new Error('Oil board size mismatch');}
    if(settings?.treeState){const tree=validateTreeSnapshot(settings.treeState);if(tree.state.n!==settings.n)throw Error('Tree board size mismatch');}
    if(settings?.networkState){const network=validateNetworkSnapshot(settings.networkState);if(network.state.n!==settings.n)throw new Error('Network board size mismatch');}
    if (settings?.fibonacciState && validateFibonacciState(settings.fibonacciState).n !== settings.n) {
        throw new Error('Fibonacci board size mismatch');
    }
    if (settings?.contourState) validateContourSnapshot(settings.contourState);
    if (!settings || !Number.isInteger(settings.n) || settings.n < 1 || settings.n > 327 ||
        !Number.isInteger(settings.activePaletteIndex) || settings.activePaletteIndex < 0 ||
        !Number.isFinite(settings.separatorPx) || settings.separatorPx < 0 ||
        typeof settings.currentSortMethod !== 'string') {
        throw new Error('Invalid history settings');
    }
}

function applyHistorySettings(settings) {
    validateHistorySettings(settings);
    if (settings.spiralMethod) {
        if (armedSimulation !== 'spiral') armSimulation('spiral', {spiralEntry:settings.spiralMethod});
        spiralMode = vorticesSpiralRules.method = settings.spiralMethod;
        updateSpiralButtonUI();
    }
    if (settings.tornadoState) {
        if (armedSimulation !== 'spiral') armSimulation('spiral', { spiralEntry:'tornado' });
        spiralMode = vorticesSpiralRules.method = 'tornado';
        vorticesSpiralRules.tornadoVersion = settings.tornadoState.version;
        vorticesSpiralRules.tornadoFrame = settings.tornadoState.frame;
        updateSpiralButtonUI();
    }
    if(settings.pulseSnapshot)restorePulseSnapshot(settings.pulseSnapshot);
    if (settings.pulseFlowState) {
        if (armedSimulation !== 'spiral') armSimulation('spiral', {spiralEntry:'pulse_sparks'});
        spiralMode = spiralRules.method = 'pulse_sparks';
        spiralRules.pulseState = restorePulseState(settings.pulseFlowState);
        updateSpiralButtonUI();
    }
    if (settings.polygonFlowState) {
        const {method,phase}=settings.polygonFlowState;
        if (armedSimulation !== 'spiral') armSimulation('spiral', {spiralEntry:method});
        spiralMode = spiralRules.method = method;
        restorePolygonFlowPhase(spiralRules, phase);
        updateSpiralButtonUI();
    }
    if (settings.gravityRules) {
        restoreGravityRules(settings.gravityRules);
    }
    if (settings.evolutionTuning) {
        if (['brightnessEvo', 'breathe', 'islands', 'dla'].includes(settings.tuningSimulation) && armedSimulation !== settings.tuningSimulation) {
            armSimulation(settings.tuningSimulation, { recordIslandsStart: false });
        }
        restoreEvolutionTuningState(settings);
    }
    if (settings.islandsState) {
        const restored = restoreIslandsSession(settings.islandsState);
        if (armedSimulation !== 'islands') armSimulation('islands', { recordIslandsStart: false });
        islandsSession = restored;
        updateIslandsButtonUI();
    }
    if(settings.cymaticsState)restoreCymaticsSnapshot(settings.cymaticsState);
    if (settings.polyrhythmState) {
        if (armedSimulation!=='polyrhythm') armSimulation('polyrhythm');
        installRecordedPolyrhythm(restorePolyrhythmState(settings.polyrhythmState));
    }
    if(settings.inkState)restoreInkSnapshot(settings.inkState);
    if(settings.oilState)restoreOilSnapshot(settings.oilState);
    if(settings.networkState)restoreNetworkSnapshot(settings.networkState);
    if(settings.treeState)restoreTreeSnapshot(settings.treeState);
    if (settings.contourState) restoreContourSnapshot(settings.contourState);
    let changed = false;
    if (currentSortMethod !== settings.currentSortMethod) {
        applySortMethod(settings.currentSortMethod);
        updateSortButtonUI();
        changed = true;
    }
    if (activePaletteIndex !== settings.activePaletteIndex && C.PALETTES[settings.activePaletteIndex]) {
        activePaletteIndex = settings.activePaletteIndex;
        updatePaletteHeader();
        changed = true;
    }
    if (n !== settings.n) {
        _performResize(settings.n);
        changed = true;
    }
    if (settings.fibonacciState) restoreFibonacciState(validateFibonacciState(settings.fibonacciState));
    else if (armedSimulation === 'fibonacci' && changed) updateFibonacciButtonUI();
    if (separatorPx !== settings.separatorPx) changed = true;
    restoreSeparatorWidth(settings.separatorPx);
    fitCurrentSeparator();
    if (changed) {
        syncSelectedColorWithPalette();
        renderToScreen(null);
    }
}

function parseHistoryMacro(lines) {
    const pattern = /\[(\d{2}:\d{2}:\d{2}\.\d{3})\](?: \[GEN:(\d+)\])? (.*?) -> (.*)/;
    const events = lines.map(line => {
        const match = line.match(pattern);
        if (!match) return null;
        return { time: Date.parse(`1970-01-01T${match[1]}Z`), eventName: match[3], details: match[4],
            isGenBased: match[2] !== undefined, targetGen: match[2] === undefined ? null : Number(match[2]) };
    });
    // Unwrap midnight before editing the timeline. Undo can move playback
    // backwards, but that must never be mistaken for a new calendar day.
    let previousRawTime = null, dayOffset = 0;
    for (const event of events) {
        if (!event) continue;
        const rawTime = event.time;
        if (previousRawTime !== null && rawTime < previousRawTime) dayOffset += 86400000;
        event.time += dayOffset;
        previousRawTime = rawTime;
    }
    // Keep stroke-relative time separate from wall time: Redo relocates the
    // stroke, but must retain the pauses and rhythm within the gesture.
    let brushStartTime = null;
    for (const event of events) {
        if (!event) continue;
        if (event.eventName === 'BRUSH_START') brushStartTime = event.time;
        if (brushStartTime !== null) event.brushElapsed = (event.time - brushStartTime + 86400000) % 86400000;
        if (event.eventName === 'BRUSH_END') brushStartTime = null;
    }
    // Metadata refers to raw log positions, not positions in the filtered playback.
    events.forEach((event, position) => {
        if (!event || event.eventName !== 'HISTORY_ACTION') return;
        const metadata = JSON.parse(event.details);
        if (metadata.recipeVersion !== 2 || !Number.isInteger(metadata.id) ||
            !Number.isInteger(metadata.from) || metadata.from < 0 || metadata.to !== position || metadata.from > position) {
            throw new Error('Invalid history action metadata');
        }
        event.historyId = metadata.id;
        for (let i = metadata.from; i < position; i++) {
            if (events[i] && !(i === 0 && events[i].eventName === 'INIT_STATE')) events[i].historyId = metadata.id;
        }
    });

    const visible = [];
    const cancelledActions = new Map();
    let removedTime = 0;
    const visibleTime = fallback => {
        for (let i = visible.length - 1; i >= 0; i--) {
            if (visible[i].eventName !== 'HISTORY_ACTION') return visible[i].time;
        }
        return fallback;
    };
    for (const event of events) {
        if (!event) continue;
        const rawTime = event.time;
        event.time -= removedTime;
        if (event.eventName === 'UNDO' || event.eventName === 'REDO') {
            const target = JSON.parse(event.details);
            if (target.recipeVersion !== 2 || !Number.isInteger(target.id)) throw new Error('Invalid history target');
            validateHistorySettings(target.settings);
            if (event.eventName === 'UNDO') {
                const start = visible.findIndex(item => item.historyId === target.id);
                if (start !== -1) {
                    const removed = visible.splice(start);
                    cancelledActions.set(target.id, removed.filter(item => item.historyId === target.id && !item.redoNetworkSetup && !item.redoTreeSetup));
                    const continuation = removed.find(item => item.eventName === 'BRUSH_CONTINUE');
                    if (continuation) {
                        // Retain simulation generations up to the cancelled brush.
                        visible.push({ ...continuation, eventName: 'PAUSE', details: '---', historyId: null });
                    }
                }
            } else {
                // Redo reuses the recorded commands, not a fresh random result or a board snapshot.
                const restored = cancelledActions.get(target.id) || [];
                const startTime = visibleTime(event.time);
                const originalStart = restored[0]?.time ?? startTime;
                // Undo kept the user's new rules. A restored segment needs its
                // original Network rules before replaying its first generation.
                if (target.networkBeforeRedo !== undefined && restored.length) {
                    const network = validateNetworkSnapshot(target.networkBeforeRedo);
                    visible.push({ ...event, eventName: 'SIMULATION_RULES',
                        details: 'Armed: network | Rules: ' + JSON.stringify(network),
                        time: startTime, historyId: target.id, isGenBased: false, targetGen: null, redoNetworkSetup: true });
                }
                if(target.treeBeforeRedo!==undefined&&restored.length){
                    const tree=validateTreeSnapshot(target.treeBeforeRedo);
                    visible.push({...event,eventName:'SIMULATION_RULES',details:'Armed: tree | Rules: '+JSON.stringify(tree),time:startTime,historyId:target.id,isGenBased:false,targetGen:null,redoTreeSetup:true});
                }
                // Relocate the action as a block, preserving all internal
                // offsets (including time-based simulations and Wind).
                visible.push(...restored.map(item => ({ ...item, time: startTime + item.time - originalStart, restoredTiming: true,
                    // Resume the paused boundary before waiting for generations.
                    ...(item.eventName === 'BRUSH_CONTINUE' ? { isGenBased: false, targetGen: null } : {}) })));
            }
            // A checkpoint is instantaneous at the retained/restored tail.
            // Rebase subsequent raw timestamps from here, so repeated edits
            // cannot accumulate waits or subtract the same interval twice.
            event.time = visibleTime(event.time);
            removedTime = rawTime - event.time;
            const tail = visible.findLast(item => item.eventName !== 'HISTORY_ACTION');
            const stopAtBoundary = event.eventName === 'REDO' && tail?.eventName === 'BRUSH_CHECKPOINT' && tail.isGenBased;
            visible.push({ ...event, eventName: 'HISTORY_SETTINGS', details: JSON.stringify(target.settings),
                historyId: event.eventName === 'REDO' ? target.id : null,
                isGenBased: Boolean(stopAtBoundary), targetGen: stopAtBoundary ? tail.targetGen : null });
        } else {
            visible.push(event);
        }
    }

    let delta = 0;
    let previousTime = null;
    let simulationRunning = false;
    let brushMotion = false;
    let windMotion = false;
    let previousBrushElapsed = null;
    return visible.filter(event => event.eventName !== 'HISTORY_ACTION').map(event => {
        if (previousTime !== null) {
            let gap = Math.max(0, event.time - previousTime);
            if (brushMotion && event.brushElapsed !== undefined && previousBrushElapsed !== null) {
                gap = Math.max(0, event.brushElapsed - previousBrushElapsed);
            }
            // Restored Wind uses its original batch rhythm rather than idle caps.
            const cap = (brushMotion || simulationRunning || (event.restoredTiming && windMotion)) && event.eventName !== 'STEP FORWARD' ? 600000 : 1000;
            delta += Math.min(gap, cap);
        }
        previousTime = event.time;
        if (event.eventName === 'WIND_WAVE') windMotion = true;
        if (event.eventName === 'WIND_END') windMotion = false;
        if (event.eventName === 'BRUSH_START') brushMotion = true;
        if (event.eventName === 'BRUSH_END') brushMotion = false;
        previousBrushElapsed = brushMotion ? event.brushElapsed : null;
        if (event.eventName === 'PLAY') simulationRunning = true;
        if (['PAUSE','HISTORY_SETTINGS','Cymatics Mode Changed','Cracks Mode Changed','Ink Mode Changed','Oil Mode Changed','Network Mode Changed','Tree Mode Changed'].includes(event.eventName)) simulationRunning = false;
        return { ...event, delta };
    });
}

function validateIslandsMacroAction(action) {
    if (action.eventName === 'CONTOUR_APPLY') {
        const value=JSON.parse(action.details);if(value.version!==1)throw new Error('Unsupported Contours action');validateContourActionRules(value.rules);
    } else if (action.eventName === 'Cracks Mode Changed') {
        const value=JSON.parse(action.details);
        if(value.version!==1||value.mode!=='off')throw new Error('Invalid Cracks mode');
    } else if (action.eventName === 'INIT_STATE') {
        const snapshot = JSON.parse(action.details);
        if (snapshot.gold !== undefined && (!Array.isArray(snapshot.gold) || snapshot.gold.length > snapshot.n * snapshot.n ||
            snapshot.gold.some(index => !Number.isInteger(index) || index < 0 || index >= snapshot.n * snapshot.n))) {
            throw new Error('Invalid initial gold cells');
        }
    } else if (action.eventName === 'ISLANDS_INIT') {
        const snapshot = JSON.parse(action.details);
        restoreIslandsSession(snapshot);
        if (snapshot.recordingVersion === undefined) {
            restoreIslandsBoard(snapshot.n, snapshot.board);
            validateHistorySettings(snapshot);
        } else if (snapshot.recordingVersion !== 2) {
            throw new Error('Unsupported Islands recording version');
        }
    } else if (action.eventName === 'Islands Mode Changed') {
        const snapshot = JSON.parse(action.details);
        if (!['off', 'classic', 'proximity', 'oil'].includes(snapshot.mode)) throw new Error('Invalid Islands mode');
        if (snapshot.mode !== 'off') restoreIslandsSession(snapshot);
    } else if (['PLAY', 'STEP FORWARD', 'SIMULATION_RULES'].includes(action.eventName)) {
        const match = action.details.match(/^Armed: islands\s+\|(?:\s+Sort:\s+[\w-]+\s+\|)?\s+Rules:\s+(.*)$/);
        if (match) restoreIslandsSession(JSON.parse(match[1]));
    }
}

function validateCymaticsMacroAction(action){
    if(action.eventName==='Cymatics Mode Changed'){
        const snapshot=JSON.parse(action.details);
        if(snapshot.mode!=='off')throw new Error('Invalid Cymatics mode');
        validateCymaticsSnapshot(snapshot);
    }
    if(['PLAY','STEP FORWARD','SIMULATION_RULES'].includes(action.eventName)){
        const match=action.details.match(/^Armed: cymatics\s+\|(?:\s+Sort:\s+[\w-]+\s+\|)?\s+Rules:\s+(.*)$/);
        if(match)validateCymaticsSnapshot(JSON.parse(match[1]));
    }
}

function parseMacroText(text) {
    const recipeLines = text.split('\n').filter(line => line.trim() !== '');
    const isHistoryRecipe = recipeLines.some(line => {
        const match = line.match(/ (INIT_STATE|HISTORY_ACTION|UNDO|REDO) -> (.*)/);
        if (!match) return false;
        try { return JSON.parse(match[2]).recipeVersion === 2; } catch { return false; }
    });
    const parsed = isHistoryRecipe ? parseHistoryMacro(recipeLines) : parseLegacyMacroText(text);
    const actions = [];
    const hasInitialState = parsed.some(action => action.eventName === 'INIT_STATE');
    let hasSimulationContext = false, simulationRunning = false;
    for (const original of parsed) {
        const action = { ...original };
        if (!hasInitialState) { actions.push(action); continue; }
        if (action.eventName === 'INIT_STATE') {
            // A fresh log may have been captured while a simulation was already
            // running. Its initial board must load before waiting for any GEN.
            action.isGenBased = false; action.targetGen = null;
            hasSimulationContext = false; simulationRunning = false;
            actions.push(action);
            const live = JSON.parse(action.details).liveSimulation;
            if (live !== undefined) {
                if (live.version !== 1 || typeof live.simulation !== 'string' || typeof live.details !== 'string' ||
                    !Number.isSafeInteger(live.generation) || live.generation < 0 ||
                    !Number.isFinite(live.elapsed) || live.elapsed < 0 ||
                    !live.details.startsWith(`Armed: ${live.simulation} |`)) throw Error('Invalid initial simulation');
                actions.push({ ...action, eventName: 'PLAY', details: live.details, resume: live });
                hasSimulationContext = true; simulationRunning = true;
            }
            continue;
        }
        if (action.eventName === 'PLAY') {
            if (!simulationRunning) { action.isGenBased = false; action.targetGen = null; }
            hasSimulationContext = true; simulationRunning = true;
        } else if (action.eventName === 'BRUSH_CONTINUE' && hasSimulationContext) {
            if (!simulationRunning) { action.isGenBased = false; action.targetGen = null; }
            simulationRunning = true;
        } else if (!simulationRunning) {
            // Older mid-run exports lack the original PLAY/rules. Replay their
            // recorded edits by time until an actual simulation start appears;
            // never invent rules or wait forever on an engine that is stopped.
            action.isGenBased = false; action.targetGen = null;
            if (['BRUSH_CHECKPOINT', 'BRUSH_CONTINUE'].includes(action.eventName)) action.orphanedSimulation = true;
        }
        if (action.eventName === 'SIMULATION_RULES') hasSimulationContext = true;
        if (['PAUSE', 'HISTORY_SETTINGS','Cymatics Mode Changed','Cracks Mode Changed','Ink Mode Changed','Oil Mode Changed','Network Mode Changed','Tree Mode Changed'].includes(action.eventName)) simulationRunning = false;
        actions.push(action);
    }
    for (const action of actions) {
        let snapshot;
        if (action.eventName === 'Game of Life Mode Changed') snapshot = JSON.parse(action.details);
        if (['PLAY','STEP FORWARD','SIMULATION_RULES'].includes(action.eventName) && action.details.startsWith('Armed: gameOfLife |')) {
            const rules = action.details.match(/\|\s+Rules:\s+(.*)$/)?.[1];
            if (rules && rules !== 'No specific rules mapping') snapshot = JSON.parse(rules);
        }
        if (snapshot?.deadColor !== undefined && !['current', 'luminance'].includes(snapshot.deadColor)) throw Error('Invalid Game of Life dead color');
    }
    for (const action of actions) {
        if (['PLAY','STEP FORWARD','SIMULATION_RULES'].includes(action.eventName) && action.details.startsWith('Armed: magnet |')) {
            const rules = action.details.match(/\|\s+Rules:\s+(.*)$/)?.[1];
            if (rules && rules !== 'No specific rules mapping') { const parsed = JSON.parse(rules); recordedMagnetAnchorLimit(parsed); recordedMagnetCombinedField(parsed); }
        }
    }
    actions.forEach(validateIslandsMacroAction);
    actions.forEach(validateCymaticsMacroAction);
    for(const action of actions){
        if(action.eventName==='Ink Mode Changed'){const value=JSON.parse(action.details);if(value.mode!=='off')throw Error('Invalid Ink mode');validateInkSnapshot(value);}
        if(action.eventName==='Oil Mode Changed'){const value=JSON.parse(action.details);if(value.mode!=='off')throw Error('Invalid Oil mode');validateOilSnapshot(value);}
        if(action.eventName==='Tree Mode Changed'){const value=JSON.parse(action.details);if(value.mode!=='off')throw Error('Invalid Tree mode');validateTreeSnapshot(value);}
        if(['PLAY','STEP FORWARD','SIMULATION_RULES'].includes(action.eventName)&&action.details.startsWith('Armed: polyrhythm |'))restorePolyrhythmState(JSON.parse(action.details.match(/\|\s+Rules:\s+(.*)$/)[1]));
        if(action.eventName==='Pulse Sparks Mode Changed')validatePulseSnapshot(JSON.parse(action.details));
        if(action.eventName==='GO_DARK'&&action.details.startsWith('pulse-seed:'))readPulseDarkSeed(action.details);
        if(['PLAY','STEP FORWARD','SIMULATION_RULES'].includes(action.eventName)&&action.details.startsWith('Armed: pulseSparks |'))validatePulseSnapshot(JSON.parse(action.details.match(/\|\s+Rules:\s+(.*)$/)[1]));
        if(action.eventName==='Network Mode Changed'){const value=JSON.parse(action.details);if(value.mode!=='off')throw Error('Invalid Network mode');validateNetworkSnapshot(value);}
        if (['PLAY','STEP FORWARD','SIMULATION_RULES'].includes(action.eventName) && action.details.startsWith('Armed: spiral |')) {
            const text = action.details.match(/\|\s+Rules:\s+(.*)$/)?.[1];
            if (text && text !== 'No specific rules mapping') {
                const value = JSON.parse(text);
                if (value.method === 'pulse_sparks' && value.pulseState) restorePulseState(value.pulseState);
            }
        }
        if(['PLAY','STEP FORWARD','SIMULATION_RULES'].includes(action.eventName)&&action.details.startsWith('Armed: ink |'))validateInkSnapshot(JSON.parse(action.details.match(/\|\s+Rules:\s+(.*)$/)[1]));
        if(['PLAY','STEP FORWARD','SIMULATION_RULES'].includes(action.eventName)&&action.details.startsWith('Armed: oil |'))validateOilSnapshot(JSON.parse(action.details.match(/\|\s+Rules:\s+(.*)$/)[1]));
        if(['PLAY','STEP FORWARD','SIMULATION_RULES'].includes(action.eventName)&&action.details.startsWith('Armed: network |'))validateNetworkSnapshot(JSON.parse(action.details.match(/\|\s+Rules:\s+(.*)$/)[1]));
        if(['PLAY','STEP FORWARD','SIMULATION_RULES'].includes(action.eventName)&&action.details.startsWith('Armed: tree |'))validateTreeSnapshot(JSON.parse(action.details.match(/\|\s+Rules:\s+(.*)$/)[1]));
        if (['PLAY','STEP FORWARD','SIMULATION_RULES'].includes(action.eventName) && action.details.startsWith('Armed: fibonacci |')) {
            validateFibonacciState(JSON.parse(action.details.match(/\|\s+Rules:\s+(.*)$/)[1]));
        }
    }
    let brushOpen = false;
    for (const action of actions) {
        if (['BRUSH_CHECKPOINT', 'BRUSH_CONTINUE'].includes(action.eventName)) {
            const record = JSON.parse(action.details);
            if (record.version !== 1 || typeof record.simulation !== 'string' ||
                !Number.isSafeInteger(record.generation) || record.generation < 0 ||
                !Number.isFinite(record.elapsed) || record.elapsed < 0) throw Error('Invalid live brush checkpoint');
            if (record.windArtwork !== undefined) {
                if (action.eventName !== 'BRUSH_CHECKPOINT' || record.simulation !== 'fibonacci') throw Error('Invalid Wind artwork checkpoint');
                const fibonacci = validateFibonacciState(record.windArtwork.fibonacci);
                restoreIslandsBoard(fibonacci.n, record.windArtwork.board);
            }
        }
        if (action.eventName === 'BRUSH_START') {
            if (brushOpen || JSON.parse(action.details).version !== 1 || action.isGenBased) throw new Error('Invalid brush motion start');
            brushOpen = true;
        } else if (action.eventName === 'BRUSH_END') {
            if (!brushOpen || JSON.parse(action.details).version !== 1) throw new Error('Invalid brush motion end');
            brushOpen = false;
        } else if (brushOpen && action.eventName !== 'DRAW_STROKE') {
            throw new Error('Unexpected action inside brush motion');
        }
    }
    // An interrupted/exported stroke may end at the end of the recording.
    if (brushOpen) actions.push({ eventName: 'BRUSH_END', details: '{"version":1}',
        delta: actions.at(-1).delta, isGenBased: false, targetGen: null });
    return actions.some(action => ['WIND_WAVE', 'WIND_END'].includes(action.eventName)) ? prepareWindMacro(actions) : actions;
}

function parseLegacyMacroText(text) {
    const lines = text.split('\n').filter(l => l.trim() !== '');
    const parsed = [];
    // --- מעבר ראשון (Pass 1): השמדה הדדית של UNDO ו-REDO ---
    const cleanLines = [];
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (line.includes('] REDO ->')) {
            // מצאנו REDO. נחפש אחורה את ה-UNDO האחרון ברשימה הנקייה ונמחק אותו
            for (let j = cleanLines.length - 1; j >= 0; j--) {
                if (cleanLines[j].includes('] UNDO ->')) {
                    cleanLines.splice(j, 1);
                    break; // מצאנו ומחקנו, אפשר לעצור את החיפוש הפנימי
                }
            }
            // לא מוסיפים את שורת ה-REDO למערך הנקי
        } else {
            cleanLines.push(line);
        }
    }
    // --------------------------------------------------------

    
    // --- משתני עזר למנגנון דחיסת הזמן ---
    let lastTimestampMs = null; 
    let cumulativeDelta = 0; 
    let isSimulationRunning = false; 
    
    // --- משתני המנגנון החכם (Squashing & Undo) ---
    let pendingUIState = []; // ישמור פעולות הגדרה זמניות
    // רשימת הפעולות שמוגדרות כ"כפתורים בדרך" (הגדרות ממשק)
    const uiEvents = [
        'Sort by', 'Gravitational Sort Mode', 
        'Spiral Mode Changed', 'Magnet Mode Changed', 
        'Nudge Mode Changed', 'Brightness Evo Mode Changed', 'DLA Mode Changed', 'Erosion Mode Changed', 'Game of Life Mode Changed', 'Chi Flow Mode Changed', 'Islands Mode Changed'
    ];

    // --- הוספה שלנו: קבוצת כפתורי הסימולציה הבלעדיים ---
    const simulationEvents = [
        'Gravitational Sort Mode', 'Spiral Mode Changed', 'Magnet Mode Changed', 
        'Nudge Mode Changed', 'Brightness Evo Mode Changed', 'DLA Mode Changed', 'Erosion Mode Changed', 'Game of Life Mode Changed', 'Chi Flow Mode Changed', 'Islands Mode Changed'
    ];


    // פעולות המשנות את הלוח וניתנות לביטול (Undo)
    const boardChangingEvents = ['DRAW_STROKE', 'GO_DARK', 'SHUFFLE_COLORS', 'STEP FORWARD', 'CONTOUR_APPLY', 'Invert Colors', 'NUDGE', 'Palette Change', 'ADAPT_COLORS', 'SEPARATOR_CHANGE', 'GRID_RESIZE'];
    

    // --- גבולות זמן (במילי-שניות) ---
    const MAX_STATIC_WAIT = 1000;
    const MAX_ACTIVE_WAIT = 600000;
    const MAX_STEP_WAIT = 1000;

// פונקציית עזר לשחרור פעולות ממתינות (מכניסה לתור את ההחלטות הסופיות)
const flushPendingUI = () => {
    if (pendingUIState.length === 0) return;

    // מרווח זמן בטוח לעיבוד (50 מילישניות)
    const UI_DELAY = 50;

    pendingUIState.forEach((action, index) => {
                parsed.push({ 
                    delta: cumulativeDelta + (index * UI_DELAY), 
                    eventName: action.eventName, 
                    details: action.details, 
                    isUndoable: false,
                    isGenBased: false,
                    targetGen: null
                });
            });

    // מקדמים את הזמן הכללי כדי שהציור או ה-Play ימתינו לסיום ההכנות
    cumulativeDelta += pendingUIState.length * UI_DELAY;
    pendingUIState = []; // איפוס הרשימה לאחר השחרור
};


cleanLines.forEach(line => {
              // תמיכה גם בחותמת הזמן הרגילה וגם בחותמת הדור החדשה [GEN:XX]
              const match = line.match(/\[(\d{2}:\d{2}:\d{2}\.\d{3})\](?: \[GEN:(\d+)\])? (.*?) -> (.*)/);
              
              if (match) {
                const [_, timeStr, genStr, eventName, details] = match;
                const targetGen = genStr ? parseInt(genStr, 10) : null;
                const isGenBased = targetGen !== null;
                const dateObj = new Date(`1970-01-01T${timeStr}Z`);
            const timeMs = dateObj.getTime();

            if (lastTimestampMs === null) {
                                lastTimestampMs = timeMs;
                                parsed.push({ delta: 0, eventName, details, isUndoable: false, isGenBased, targetGen });
                
                if (eventName === 'PLAY') isSimulationRunning = true;
                if (eventName === 'PAUSE') isSimulationRunning = false;
                return;
            }

            const originalGap = timeMs - lastTimestampMs;
            let currentCap = isSimulationRunning ? MAX_ACTIVE_WAIT : MAX_STATIC_WAIT;
            if (eventName === 'STEP FORWARD') currentCap = MAX_STEP_WAIT;

            const compressedGap = Math.min(originalGap, currentCap);
            
            // שומרים את הזמן הנוכחי לפני שנוסיף לו את הפער החדש
            const timeBeforeThisAction = cumulativeDelta;
            cumulativeDelta += compressedGap;
            lastTimestampMs = timeMs;

// --- 1. מנגנון ה-Undo החכם (מחיקת ההיסטוריה וקיזוז הזמן) ---
if (eventName === 'UNDO') {
    for (let i = parsed.length - 1; i >= 0; i--) {
        
        // מקרה א': ביטול של ריצת סימולציה (מוחקים את כל הבלוק מ-PLAY ועד PAUSE)
        if (parsed[i].eventName === 'PAUSE') {
            // מחפשים את ה-PLAY התואם שהתחיל את הריצה הזו
            for (let j = i - 1; j >= 0; j--) {
                if (parsed[j].eventName === 'PLAY') {
                    const timeBeforePlay = parsed[j].delta;
                    
                    // חישוב הזמן "המת" שצריך לקזז מציר הזמן
                    const shift = cumulativeDelta - timeBeforePlay;
                    
                    // חיתוך כירורגי: מוחקים את ה-PLAY, ה-PAUSE, *וכל* הפעולות שקרו ביניהם
                    const deleteCount = i - j + 1;
                    parsed.splice(j, deleteCount); 
                    
                    // עדכון חותמות הזמן של פעולות הממשק ששרדו לאחר נקודת החיתוך
                    for (let k = j; k < parsed.length; k++) {
                        parsed[k].delta = Math.max(0, parsed[k].delta - shift);
                    }
                    
                    cumulativeDelta -= shift; // עדכון השעון הכללי
                    break;
                }
            }
            break; // סיימנו לטפל בלחיצת ה-Undo הזו
        } 
        
        // מקרה ב': ביטול של פעולת לוח רגילה (ציור, רנדומיזציה וכו')
        else if (parsed[i].isUndoable) {
            const timeOfMistake = parsed[i].delta;
            
            // חישוב הזמן "המת" שצריך לקזז מציר הזמן
            const shift = cumulativeDelta - timeOfMistake;
            
            parsed.splice(i, 1); // מחיקת פעולת הלוח מהתור
            
            // עדכון חותמות הזמן של פעולות הממשק ששרדו לאחר מחיקת הטעות
            for (let k = i; k < parsed.length; k++) {
                parsed[k].delta = Math.max(0, parsed[k].delta - shift);
            }
            
            cumulativeDelta -= shift; // עדכון השעון הכללי
            break;
        }
    }
    return; // מדלגים ולא דוחפים את ה-UNDO עצמו לתור
}

// --- 2. מנגנון סינון ה"כפתורים בדרך" (Squashing) ---
            if (!isSimulationRunning && uiEvents.includes(eventName)) {
                
                // התיקון שלנו: אם המשתמש לחץ על סימולציה, מוחקים מהתור סימולציות אחרות שהוא התלבט לגביהן
                if (simulationEvents.includes(eventName)) {
                    pendingUIState = pendingUIState.filter(a => !simulationEvents.includes(a.eventName));
                }

                const existingIndex = pendingUIState.findIndex(a => a.eventName === eventName);
                if (existingIndex !== -1) {
                    pendingUIState[existingIndex].details = details; // דורסים את הקליק הישן (למשל החלפת פלטה)
                } else {
                    pendingUIState.push({ eventName, details }); // מוסיפים קליק חדש
                }
                
                // מקזזים את הזמן של הלחיצה הזו מציר הזמן, כדי שלא תייצר עיכוב שווא
                cumulativeDelta = timeBeforeThisAction;
                return; 
            }
            
            // הגענו לכאן? מדובר בפעולה רגילה או פעולת ביצוע מהותית.
            // קודם נשחרר את כל שינויי הממשק שהמתינו (אם היו כאלו) אל התור.
            flushPendingUI();

            if (eventName === 'PLAY') isSimulationRunning = true;
            if (eventName === 'PAUSE') isSimulationRunning = false;

            // בודקים אם זו פעולה שניתן לעשות לה Undo בעתיד
            const isUndoable = boardChangingEvents.includes(eventName) || 
                               (eventName === '--' && details === 'Palette Randomized');

            // דחיפת הפעולה לתור המאקרו להפעלה
            parsed.push({ delta: cumulativeDelta, eventName, details, isUndoable, isGenBased, targetGen });
        }
    });

    // דחיפה אחרונה למקרה שהקובץ הסתיים עם שינויי ממשק שטרם שוחררו
    flushPendingUI();
    
    return parsed;
}

function toggleMacroFullScreen() {
    isMacroFullscreen = !isMacroFullscreen;
    const isDesktop = window.innerWidth > 768; // זיהוי פשוט של דסקטופ לפי רוחב המסך

    if (isMacroFullscreen) {
        dom.appContainer.classList.add('macro-fullscreen'); // הסתרת הממשק שלנו
        
    // בקשת מסך מלא אמיתי מהדפדפן - פועל כעת גם בדסקטופ וגם במובייל!
    if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(err => console.log("Fullscreen API blocked", err));
    }
    } else {
        dom.appContainer.classList.remove('macro-fullscreen'); // החזרת הממשק
        evolutionDrawer?.followMacro();
        
        // יציאה ממסך מלא של הדפדפן
        if (document.fullscreenElement) {
            document.exitFullscreen().catch(err => console.log("Fullscreen exit blocked", err));
        }
    }
    updateLayout(); // קורא למנוע למתוח את הקנבס
}

// מאזין ליציאה ממסך מלא (למשל לחיצה על Esc) כדי להחזיר את לוח הבקרה למקום
document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && isMacroFullscreen) {
        macroEnding?.cancel();
        isMacroFullscreen = false;
        dom.appContainer.classList.remove('macro-fullscreen');
        evolutionDrawer?.followMacro();
        updateLayout();
    }
});


function getWindReplay() {
    if (!windReplay) windReplay = createWindReplay({
        context: () => ({ n, paletteLength: paletteLen() }),
        paint: (index, rank, wave) => applyWindCell(boardState, index, rank, wave, performance.now()),
        onFrame: startAnimationLoop,
        onIdle: () => {
            if (!isMacroPlaying) return;
            const waiting = replayWindBatch?.ending;
            if (waiting) finishWindReplay();
            if (currentMacroStep >= macroQueue.length) finishMacroPlayback();
            else if (waiting) scheduleNextMacroStep();
        }
    });
    return windReplay;
}

function finishWindReplay(reason = 'complete', elapsed = null) {
    if (!replayWindBatch) return;
    const batch = replayWindBatch; replayWindBatch = null;
    window.logArtEvent('WIND_END', JSON.stringify({ windVersion: 1, batch: batch.id,
        elapsed: elapsed ?? Math.max(0, performance.now() - batch.time), reason }), true);
    if (!isLifePlaying || !simulationStartState) pushHistory({ before: batch.before, after: getCurrentState({ forHistory: true }) });
}

function executeWindMacro(action) {
    const record = validateWindCommand(action);
    if (action.eventName === 'WIND_WAVE') {
        if (!replayWindBatch) {
            const time = performance.now();
            replayWindClocks.set(action.windGroup, time);
            replayWindBatch = { id: nextWindBatchId(), time, before: getCurrentState({ forHistory: true }) };
        }
        window.logArtEvent('WIND_WAVE', JSON.stringify({ ...record, batch: replayWindBatch.id }), true);
        const origin = getWindReplay().emit(record, replayWindBatch.time + record.elapsed);
        if (record.voronoiSeed && armedSimulation === 'fibonacci') addVoronoiSeed(getFibonacciState(), origin);
    } else {
        if (record.reason === 'stop') windReplay?.stop();
        else windReplay?.advance();
        // A reduced-motion capture may finish sooner than animated playback.
        // Let the viewer's fronts settle before later board edits or history.
        if (record.reason === 'complete' && windReplay?.activeWaves && replayWindBatch) {
            replayWindBatch.ending = true;
            return;
        }
        finishWindReplay(record.reason, record.elapsed);
    }
}

function getMacroEnding() {
    if (!macroEnding) {
        const clearPresentation = () => {
            macroActivity?.stop();
            dom.appContainer.classList.remove('macro-returning');
        };
        macroEnding = createMacroEnding({
            onExit: () => {
                if (!isMacroFullscreen) return;
                dom.appContainer.classList.add('macro-returning');
                toggleMacroFullScreen();
            },
            onFinish: clearPresentation,
            onCancel: clearPresentation
        });
    }
    return macroEnding;
}

function finishMacroPlayback() {
    // A file without a final END still lets its last wave settle naturally.
    if (windReplay?.activeWaves) return;
    if (typeof macroEnding !== 'undefined' && macroEnding?.active()) return;
    finishWindReplay();
    const presentFinalFrame = typeof isMacroFullscreen !== 'undefined' && isMacroFullscreen;
    if (presentFinalFrame) macroActivity?.finish();
    // Cleanup/pause immediately; only the fullscreen presentation is delayed.
    stopMacro({ preserveFullscreen: presentFinalFrame, preserveActivity: presentFinalFrame });
    if (isLifePlaying) pauseLife();
    if (presentFinalFrame) getMacroEnding().start();
}

function finishBrushReplay() {
    if (!replayBrushBefore) return;
    const before = replayBrushBefore;
    replayBrushBefore = null;
    pushHistory({ before, after: getCurrentState({ forHistory: true }) });
}

function stopMacro({ preserveFullscreen = false, preserveActivity = false } = {}) {
    const wasEnding = typeof macroEnding !== 'undefined' && macroEnding?.active();
    if (typeof macroEnding !== 'undefined') macroEnding?.cancel();
    if (!preserveActivity && typeof macroActivity !== 'undefined') macroActivity?.stop();
    if (replayBrushBefore) {
        window.logArtEvent('BRUSH_END', '{"version":1}', true);
        finishBrushReplay();
    }
    clearTimeout(macroTimerId);
    macroTimerId = null;
    macroQueue = [];
    macroPaletteContext.reset();
    isMacroLoaded = false;
    isMacroPlaying = false;
    updateBrushWindSelector();
    windReplay?.stop();
    finishWindReplay('stop');
    if (isLifePlaying) pauseLife();
    replayWindClocks.clear();
    if(replayBrightnessPreferences){
        Object.assign(evolutionTuning.brightnessEvo,replayBrightnessPreferences.rules);
        brightnessEvoMode=replayBrightnessPreferences.mode;replayBrightnessPreferences=null;
        updateBrightnessEvoButtonUI();
    }
    try {
        if (typeof settingsProfiles !== 'undefined') settingsProfiles?.endReplay();
    } catch (error) {
        // Profile validation must never leave the macro overlay blocking the board.
        console.error('Failed to finish macro profile capture:', error);
    }
    replayNudgeTiming = null;
    replayTuringRules = null;
    replayTuringVersion = 1;
    replayTuringHistory = false;
    replayMagnetAnchorLimit = null;
    replayMagnetCombinedField = null;
    replayCymaticsRules=null; replayInkRules=null; replayOilRules=null; replayNetworkRules=null;replayPulseRules=null; replayTreeRules=null; replayTreeBrush=null;
    if(typeof updateCymaticsButtonUI==='function')updateCymaticsButtonUI();
    if(typeof updateInkButtonUI==='function')updateInkButtonUI();
    if(typeof updateNetworkButtonUI==='function')updateNetworkButtonUI();
    if(typeof updatePulseButtonUI==='function')updatePulseButtonUI();
    if(typeof updateTreeButtonUI==='function')updateTreeButtonUI();
    if (typeof updateFibonacciButtonUI === 'function') updateFibonacciButtonUI();
    replayCracksMaterial = null; replayCracksGrowth = null; replayCracksBrush = null;
    if(typeof updateContourButtonUI==='function')updateContourButtonUI();
    if(typeof cycleMemory!=='undefined'&&cycleMemory.enabled()){
        if(cycleMemoryAfterReplay)cycleMemoryAfterReplay={simulation:activeEvolutionControl(),mode:currentCycleMode(activeEvolutionControl())};
        refreshCycleIcons();
    }
    currentMacroStep = 0;
    pendingMacroPalette = null; 
    isSelectingMacroPalette = false; 
    
    // Releasing controls must never depend on an animation accepting its callback.
    dom.macroOverlay.classList.remove('active', 'running');
    if (preserveFullscreen) { dom.boardOverlay.style.opacity = '0'; return; }
    if (typeof isMacroFullscreen !== 'undefined' && isMacroFullscreen) {
        if (isAnimating || wasEnding) {
            toggleMacroFullScreen();
        } else {
            animateBoardTransition(() => {
                if (isMacroFullscreen) toggleMacroFullScreen();
            });
        }
    } else {
        dom.boardOverlay.style.opacity = '0';
    }
}


function playMacro() {
    if (!isMacroLoaded || currentMacroStep >= macroQueue.length) return;
    if (typeof macroEnding !== 'undefined') macroEnding?.cancel();
    if (currentMacroStep === 0) {
        macroPaletteContext.reset();
        replayMagnetAnchorLimit = DEFAULT_MAGNET_ANCHOR_LIMIT;
        replayMagnetCombinedField = false;
    }
    
    if(typeof cycleMemory!=='undefined')cycleMemoryAfterReplay=true;
    isMacroPlaying = true;
    if (typeof macroActivity !== 'undefined') macroActivity?.start();
    isSelectingMacroPalette = false; // איפוס בטיחות למקרה שהמודל נסגר ידנית
    
    // מפעיל את ה"ריצה" שמסתירה את הכפתור אבל משאירה את הרקע הכהה
    dom.macroOverlay.classList.add('running');
    dom.boardOverlay.style.opacity = '0'; // מעלים את ההחשכה מהגריד בפייד-אאוט

    macroStartTime = performance.now() - (currentMacroStep > 0 ? macroQueue[currentMacroStep - 1].delta : 0);
    scheduleNextMacroStep();
}


function pauseMacro() {
    isMacroPlaying = false;
    clearTimeout(macroTimerId);
    macroTimerId = null;
    dom.macroOverlay.classList.remove('active');
    dom.iconPlay.style.display = 'block';
    dom.iconPause.style.display = 'none';
}

function scheduleNextMacroStep() {
        if (!isMacroPlaying || currentMacroStep >= macroQueue.length) return;
    // A timed action owns the queue until it fires. Simulation frames can
    // arrive meanwhile and must never schedule or consume that action again.
    if (macroTimerId !== null || replayWindBatch?.ending) return;
    
        let nextAction = macroQueue[currentMacroStep];
    // After Redo resumes a checkpoint, paint same-generation samples before
    // allowing the next animation frame to advance the simulation.
    while (nextAction?.isGenBased && nextAction.eventName !== 'WIND_WAVE' && isLifePlaying &&
        currentGenerationCount >= nextAction.targetGen && !replayWindBatch?.ending) {
        executeMacroAction(nextAction);
        currentMacroStep++;
        if (currentMacroStep >= macroQueue.length) { finishMacroPlayback(); return; }
        nextAction = macroQueue[currentMacroStep];
    }
    
        // אם הפעולה הבאה מבוססת על מספר דורות בסימולציה שרצה כרגע,
        // אנחנו לא מתזמנים טיימר! gameLoop יקרא לפעולה הזו באופן טבעי.
    if (nextAction.isGenBased && !(nextAction.eventName === 'WIND_WAVE' &&
        isLifePlaying && currentGenerationCount >= nextAction.targetGen)) return;
    
    const windClock = replayWindClocks.get(nextAction.windGroup);
    const targetTime = windClock === undefined ? macroStartTime + nextAction.delta : windClock + nextAction.windElapsed;
        const delay = Math.max(0, targetTime - performance.now());
    
        macroTimerId = setTimeout(() => {
        macroTimerId = null;
        if (!isMacroPlaying) return;
        
        executeMacroAction(nextAction);
        currentMacroStep++;

        if (currentMacroStep >= macroQueue.length) {
            finishMacroPlayback();
        } else {
            scheduleNextMacroStep(); // מכין את הפקודה הבאה בתור
        }
    }, delay);
}

function applyMacroRules(details) {
    // מחלצים מתוך הטקסט את שם הסימולציה, שיטת המיון ואת אובייקט ה-JSON של החוקים
    let match = details.match(/Armed: (\w+)\s+\|\s+Sort:\s+([\w-]+)\s+\|\s+Rules:\s+(.*)/);
    let sim, sortMethod, rulesStr;

    if (match) {
        sim = match[1];
        sortMethod = match[2];
        rulesStr = match[3];
    } else {
        // תאימות לאחור: לקבצי מאקרו ישנים שאין בהם את שיטת המיון
        match = details.match(/Armed: (\w+)\s+\|\s+Rules:\s+(.*)/);
        if (!match) return null;
        sim = match[1];
        rulesStr = match[2];
    }

    const restoredInk=sim==='ink'?validateInkSnapshot(JSON.parse(rulesStr)):null;
    const restoredOil=sim==='oil'?validateOilSnapshot(JSON.parse(rulesStr)):null;
    const restoredPulse=sim==='pulseSparks'?validatePulseSnapshot(JSON.parse(rulesStr)):null;
    const restoredNetwork=sim==='network'?validateNetworkSnapshot(JSON.parse(rulesStr)):null;
    const restoredTree=sim==='tree'?validateTreeSnapshot(JSON.parse(rulesStr)):null;
    const restoredFibonacci = sim === 'fibonacci' ? validateFibonacciState(JSON.parse(rulesStr)) : null;
    const restoredPolyrhythm=sim==='polyrhythm'?validatePolyrhythmBoardState(JSON.parse(rulesStr),n):null;
    const restoredCymatics=sim==='cymatics'?validateCymaticsSnapshot(JSON.parse(rulesStr)):null;
    const restoredIslands = sim === 'islands' ? restoreIslandsSession(JSON.parse(rulesStr)) : null;

// כופה את שיטת המיון אם היא קיימת ואינה תואמת למה שמוגדר כרגע בקנבס
if (sortMethod && currentSortMethod !== sortMethod) {
    applySortMethod(sortMethod);
    if (typeof updateSortButtonUI === 'function') updateSortButtonUI();
}


    // מוודאים שהסימולציה הנכונה חמושה בממשק
    if (armedSimulation !== sim) armSimulation(sim, {
        ...(sim === 'spiral' && /"method"\s*:\s*"(tornado|left|a)"/.test(rulesStr) ? {spiralEntry:rulesStr.match(/"method"\s*:\s*"(tornado|left|a)"/)[1]} : {}),
        ...(sim === 'gravitationalSort' && /"direction"\s*:\s*"(turbine2|black_hole)"/.test(rulesStr) ? {gravityEntry:rulesStr.match(/"direction"\s*:\s*"(turbine2|black_hole)"/)[1]} : {})
    });

    if(sim==='ink'){restoreInkSnapshot(restoredInk);return sim;}
    if(sim==='oil'){restoreOilSnapshot(restoredOil);return sim;}
    if(sim==='pulseSparks'){restorePulseSnapshot(restoredPulse);return sim;}
    if(sim==='network'){restoreNetworkSnapshot(restoredNetwork);return sim;}
    if(sim==='tree'){restoreTreeSnapshot(restoredTree);return sim;}
    if (restoredFibonacci) { restoreFibonacciState(restoredFibonacci); return sim; }
    if(restoredPolyrhythm){installRecordedPolyrhythm(restoredPolyrhythm);return sim;}
    if(sim==='cymatics'){restoreCymaticsSnapshot(restoredCymatics);return sim;}
    if (sim === 'islands') {
        islandsSession = restoredIslands;
        updateIslandsButtonUI();
        evolutionTuning.islands = { activity: restoredIslands.activity ?? .05 };
        return sim;
    }

    if (sim === 'nudgeBrighter' || sim === 'nudgeDarker') {
        applyNudgeTiming(rulesStr);
        return sim;
    }
    replayNudgeTiming = null;

    // הטמעת החוקים (Rules Injection)
    if (sim === 'contour' && rulesStr === "No specific rules mapping") {
        contourMode = 'contours'; cracksState = null;
        updateContourButtonUI();
    }
    if (sim === 'erosion' && rulesStr === "No specific rules mapping") {
        erosionRules = restoreErosionRules({});
        updateErosionButtonUI();
    }
    if (sim === 'magnet') { replayMagnetAnchorLimit = DEFAULT_MAGNET_ANCHOR_LIMIT; replayMagnetCombinedField = false; delete magnetRules.anchorLimit; delete magnetRules.fieldModel; }
    if (sim === 'magnet' && rulesStr === 'No specific rules mapping') {magnetRules.method='magnet';magnetMode='magnet';}
    if (sim === 'magnet') delete magnetRules.anchorColor; // Old recordings never inherit the viewer's anchor preference.
    if (sim === 'gameOfLife' && rulesStr === "No specific rules mapping") { delete gameOfLifeRules.genetics; delete gameOfLifeRules.deadColor; }
    if (sim === 'turing') { replayTuringVersion = 1; replayTuringHistory = false; }
    if (rulesStr !== "No specific rules mapping") {
        try {
            if (sim === 'brightnessEvo') {
                const saved = rulesStr.startsWith('Mode: ') ? { mode: rulesStr.slice(6) } : JSON.parse(rulesStr);
                evolutionTuning.brightnessEvo = validateEvolutionTuning({ brightnessEvo: saved.tuning ?? {} }).brightnessEvo;
                brightnessEvoMode = saved.mode;
                if (typeof updateBrightnessEvoButtonUI === 'function') updateBrightnessEvoButtonUI();
            } else if (sim === 'breathe') {
                const saved = rulesStr.startsWith('Mode: ') ? { mode: rulesStr.slice(6) } : JSON.parse(rulesStr);
                evolutionTuning.breathe = validateEvolutionTuning({ breathe: saved.tuning ?? {} }).breathe;
                breatheEvoMode = saved.mode;
                if (typeof updateBreatheEvoButtonUI === 'function') updateBreatheEvoButtonUI();
            } else {
                const parsedRules = JSON.parse(rulesStr);
                if (sim === 'gameOfLife') restoreGameOfLifeRules(parsedRules);
                else if (sim === 'gravitationalSort') {
                    if (parsedRules.lineStrength !== undefined) validateGravitySnapshot(parsedRules);
                    restoreGravityRules(parsedRules);
                }
                else if (sim === 'erosion') {
                    erosionRules = restoreErosionRules(parsedRules);
                    updateErosionButtonUI();
                }
                else if (sim === 'dla') {
                    evolutionTuning.dla = validateEvolutionTuning({ dla: parsedRules.tuning ?? {} }).dla;
                    if (parsedRules.mode) dlaMode = parsedRules.mode;
                    // `mode` belongs to playback/UI, not to the persisted DLA rules.
                    for (const key of ['colorGenetics', 'injectFromEdges', 'fastMode']) {
                        if (typeof parsedRules[key] === 'boolean') dlaRules[key] = parsedRules[key];
                    }
                    if (typeof updateDlaButtonUI === 'function') updateDlaButtonUI();
                }
                else if (sim === 'contour') {
                    const preferenceMaterial = contourRules.material;
                    const preferenceGrowth = contourRules.growth;
                    contourRules = { sensitivity: parsedRules.sensitivity ?? 75, lineColor: CONTOUR_LINE_COLORS.includes(parsedRules.lineColor) ? parsedRules.lineColor : 'darkest', ...(preferenceMaterial ? {material:preferenceMaterial} : {}), ...(preferenceGrowth ? {growth:preferenceGrowth} : {}) };
                    replayCracksGrowth = validateCracksGrowth(parsedRules.growth);
                    replayCracksBrush = validateCracksBrush(parsedRules.brush);
                    replayCracksMaterial = parsedRules.material ? validateCracksMaterial(parsedRules.material) : {enabled:false,strength:80};
                    contourMode = parsedRules.mode === 'cracks' ? 'cracks' : 'contours';
                    cracksState = parsedRules.cracksState ? restoreCracksState(parsedRules.cracksState) : null;
                    updateContourButtonUI();
                }
                else if (sim === 'spiral') {
                    spiralMode = parsedRules.method || spiralMode;
                    const rules = getActiveSpiralRules();
                    Object.assign(rules, parsedRules, {tornadoVersion: [2, 3].includes(parsedRules.tornadoVersion) ? parsedRules.tornadoVersion : 1, tornadoFrame: Number.isSafeInteger(parsedRules.tornadoFrame) && parsedRules.tornadoFrame >= 0 ? parsedRules.tornadoFrame : 0});
                    restorePolygonFlowPhase(rules, parsedRules.polygonFlowPhase);
                    if (spiralMode === 'pulse_sparks' && parsedRules.pulseState) {
                        const pulse = restorePulseState(parsedRules.pulseState);
                        if (pulse.n !== n) throw Error('Pulse board size mismatch');
                        rules.pulseState = pulse;
                    }
                    if (typeof updateSpiralButtonUI === 'function') updateSpiralButtonUI();
                }
                else if (sim === 'magnet') {
                    const { anchorLimit, fieldModel, ...preferences } = parsedRules;
                    replayMagnetAnchorLimit = recordedMagnetAnchorLimit(parsedRules);
                    replayMagnetCombinedField = recordedMagnetCombinedField(parsedRules);
                    Object.assign(magnetRules, preferences);
                    magnetMode = parsedRules.method || magnetMode;
                    if (typeof updateMagnetButtonUI === 'function') updateMagnetButtonUI();
                }
                else if (sim === 'sandpile') restoreChiFlowRules(parsedRules);
                else if (sim === 'turing') {
                    const { turingVersion, runtimeHistory, reseed, ...rules } = parsedRules;
                    replayTuringRules = { ...(replayTuringRules ?? turingRules), ...rules };
                    replayTuringVersion = turingVersion === 2 || turingVersion === TURING_INTRO_VERSION ? turingVersion : 1;
                    replayTuringHistory = turingVersion === 2 || runtimeHistory === true;
                    if (reseed === true) turingState = null;
                }
            }
        } catch (e) {
            console.error("Failed to parse macro rules:", e);
        }
    }
    return sim;
}



function executeMacroAction(action) {
    validateIslandsMacroAction(action);
    if (typeof macroActivity !== 'undefined') macroActivity?.record(action);
    //console.log("Macro Execution:", action.eventName, "->", action.details);
    isExecutingMacroCommand = true; // מדליקים דגל כדי לא להפעיל את ה-Kill Switch
    if (['WIND_WAVE', 'WIND_END'].includes(action.eventName)) {
        try { executeWindMacro(action); }
        finally { isExecutingMacroCommand = false; }
        return;
    }

    // הזרקה אקטיבית: המאקרו מדווח באופן יזום ומוחלט על כל פעולה שהוא מנגן, ומונע כפילויות!
        // Undo/redo log their resolved target below, including when replaying an old recipe.
        if (action.eventName !== 'UNDO' && action.eventName !== 'REDO') {
            window.logArtEvent(action.eventName, action.details, true);
        }

    // === פיענוח ופריסת המצב ההתחלתי ===
    if (action.eventName === 'INIT_STATE') {
        try {
            const initState = JSON.parse(action.details);
            macroPaletteContext.record(C.PALETTES[initState.pal] ? initState.pal : null);
            

            // 1. הגדרת משתני הסביבה ההתחלתיים
            n = initState.n;
            // אם המשתמש בחר פלטה חלופית (pendingMacroPalette), נדרוס את המקורית
            activePaletteIndex = pendingMacroPalette !== null ? pendingMacroPalette : initState.pal;
            restoreSeparatorWidth(initState.sep ?? 0);
            

            if (currentSortMethod !== initState.sort) {
                applySortMethod(initState.sort);
            }

            syncSelectedColorWithPalette();

            // 2. יצירת לוח ריק בגודל הנכון ושחזור הצבעים מהמחרוזת הדחוסה
            turingState = null;
            turingHistoryPreview = null;
            initializeBoardAndCanvas(true);
            const boardParts = initState.board.split(',');
            let tileIndex = 0;
            
            boardParts.forEach(part => {
                const [countStr, kStr] = part.split('x');
                const count = parseInt(countStr, 10);
                const kVal = parseInt(kStr, 10);
                
                for (let i = 0; i < count; i++) {
                    if (boardState[tileIndex]) {
                        boardState[tileIndex].k = kVal;
                        boardState[tileIndex].v = kVal;
                        boardState[tileIndex].isGold = false; // Legacy recordings have no gold metadata.
                    }
                    tileIndex++;
                }
            });

            for (const index of initState.gold ?? []) boardState[index].isGold = true;

            // 3. עדכון הממשק (UI)
            updatePaletteHeader();
            applySeparator();
            if (typeof updateSortButtonUI === 'function') updateSortButtonUI();
            renderToScreen(null);
            historyRecipeCursor = artRecipeLog.length;

        } catch(e) {
            console.error("Failed to parse INIT_STATE:", e);
        }
    }
    // ==================================
    

    else if (action.eventName === 'ISLANDS_INIT') {
        const snapshot = JSON.parse(action.details);
        const session = restoreIslandsSession(snapshot);
        if (isLifePlaying) pauseLife();
        if (armedSimulation !== 'islands') armSimulation('islands', { recordIslandsStart: false });
        // Old recipes retain their recorded starting board; new ones use the live board.
        if (snapshot.recordingVersion === undefined) {
            const tiles = restoreIslandsBoard(snapshot.n, snapshot.board);
            if (!C.PALETTES[snapshot.activePaletteIndex]) throw new Error('Invalid Islands palette');
            applyState({ ...snapshot, activePaletteIndex: pendingMacroPalette ?? snapshot.activePaletteIndex, tiles, islandsState: session });
            macroPaletteContext.record(snapshot.activePaletteIndex);
            renderToScreen(null);
        }
        islandsSession = session;
        updateIslandsButtonUI();
    }
    else if (action.eventName === 'Islands Mode Changed') {
        const snapshot = JSON.parse(action.details);
        if (snapshot.mode === 'off') {
            if (armedSimulation === 'islands') {
                if (isLifePlaying) pauseLife();
                armSimulation(null);
            }
        } else {
            const session = restoreIslandsSession(snapshot);
            if (armedSimulation !== 'islands') armSimulation('islands', { recordIslandsStart: false });
            islandsSession = session;
            evolutionTuning.islands = { activity: session.activity ?? .05 };
        }
        updateIslandsButtonUI();
    }
    else if (action.eventName === 'EVOLUTION_TUNING') {
        const state = JSON.parse(action.details);
        if (armedSimulation !== state.simulation) armSimulation(state.simulation, { recordIslandsStart: false });
        restoreEvolutionTuningState(state);
        if (islandsSession && state.simulation === 'islands') islandsSession.activity = evolutionTuning.islands.activity;
    }
    else if (action.eventName === 'HISTORY_SETTINGS') {
        if (isLifePlaying) pauseLife();
        const settings = JSON.parse(action.details);
        const paletteIndex = macroPaletteContext.historyPalette(settings.activePaletteIndex,
            { selected: pendingMacroPalette, current: activePaletteIndex });
        applyHistorySettings(paletteIndex === settings.activePaletteIndex ? settings : { ...settings, activePaletteIndex: paletteIndex });
        macroPaletteContext.record(C.PALETTES[settings.activePaletteIndex] ? settings.activePaletteIndex : null);
        historyRecipeCursor = artRecipeLog.length;
    }
    else if (action.eventName === 'Palette Change') {
        // מפרידים בין שם הפלטה לשיטת המיון (אם קיימת)
        const parts = action.details.split(' | Sort: ');
        const paletteName = parts[0];
        const sortMethod = parts[1];

        // מעדכנים את שיטת המיון קודם, אם היא סופקה ולא תואמת לנוכחית
        if (sortMethod && currentSortMethod !== sortMethod) {
            applySortMethod(sortMethod);
            if (typeof updateSortButtonUI === 'function') updateSortButtonUI();
        }

        const pIndex = C.PALETTES.findIndex(p => p.name === paletteName || p.originalName === paletteName);
        if(pIndex !== -1) {
            switchToPalette(pIndex);
            macroPaletteContext.record(pIndex);
        }
    }


    else if (action.eventName === '--' && action.details === 'Palette Randomized') {
        randomizeAll();
    } 
    else if (action.eventName === 'GO_DARK') {
        // Earlier recipes reset to the first Fibonacci mode when clearing.
        performAction(() => goDark({
            keepFibonacciMode: action.details === 'keep-cycle-mode',
            pulseEmissionSeed: armedSimulation === 'pulseSparks' ? readPulseDarkSeed(action.details) : undefined
        }));
    }
    else if (action.eventName === 'ADAPT_COLORS') {
        adaptColors();
    }
    else if (action.eventName === 'Sort by') {
        applySortMethod(action.details);
        if (typeof updateSortButtonUI === 'function') updateSortButtonUI();
    }

    else if (action.eventName === 'CONTOUR_APPLY') {
        const value=JSON.parse(action.details);if(value.version!==1)throw new Error('Unsupported Contours action');applyContoursOnce(value.rules);
    }
    else if (action.eventName === 'NUDGE_SPEED') {
        applyNudgeTiming(action.details);
    }
    else if (action.eventName === 'PAUSE') {
        pauseLife();
    } 
    else if (action.eventName === 'Cracks Mode Changed') {
        if(armedSimulation==='contour'&&contourMode==='cracks'){if(isLifePlaying)pauseLife();armSimulation(null);}
        updateContourButtonUI();
    }
    else if (action.eventName === 'Ink Mode Changed') {
        validateInkSnapshot(JSON.parse(action.details));
        if(armedSimulation==='ink'){if(isLifePlaying)pauseLife();armSimulation(null);}
        updateInkButtonUI();
    }
    else if (action.eventName === 'Oil Mode Changed') {
        validateOilSnapshot(JSON.parse(action.details));
        if(armedSimulation==='oil'){if(isLifePlaying)pauseLife();armSimulation(null);}
    }
    else if(action.eventName==='Tree Mode Changed'){
        validateTreeSnapshot(JSON.parse(action.details));
        if(armedSimulation==='tree'){if(isLifePlaying)pauseLife();armSimulation(null);}
        updateTreeButtonUI();
    }
    else if (action.eventName === 'Network Mode Changed') {
        validateNetworkSnapshot(JSON.parse(action.details));
        if(armedSimulation==='network'){if(isLifePlaying)pauseLife();armSimulation(null);}
        updateNetworkButtonUI();
    updatePulseButtonUI();
    }
    else if (action.eventName === 'Cymatics Mode Changed') {
        validateCymaticsMacroAction(action);
        const snapshot=validateCymaticsSnapshot(JSON.parse(action.details));
        if(armedSimulation==='cymatics'){if(isLifePlaying)pauseLife();armSimulation(null);}
        replayCymaticsRules=snapshot.rules;cymaticsState=snapshot.state;updateCymaticsButtonUI();
    }
    else if(action.eventName==='Pulse Sparks Mode Changed'){validatePulseSnapshot(JSON.parse(action.details));if(armedSimulation==='pulseSparks'){if(isLifePlaying)pauseLife();armSimulation(null);}}
    else if (action.eventName === 'Polyrhythm Off') {
        if (armedSimulation === 'polyrhythm' && !isLifePlaying) armSimulation(null);
    }
    else if (action.eventName === 'Fibonacci Off') {
        if (armedSimulation === 'fibonacci' && !isLifePlaying) armSimulation(null);
    }
    else if (action.eventName === 'SIMULATION_RULES') {
        applyMacroRules(action.details);
    }
    else if (action.eventName === 'PLAY') {
        const sim = applyMacroRules(action.details);
        if (sim && !isLifePlaying) togglePlayPauseLife({ deferFirstGeneration: Boolean(action.resume) });
        if (sim && action.resume) {
            currentGenerationCount = action.resume.generation;
            if (sim === 'breathe') breatheStartTime = performance.now() - action.resume.elapsed;
        }
    } 
    else if (action.eventName === 'STEP FORWARD') {
        applyMacroRules(action.details);
        stepForward();
    }
    else if (action.eventName === 'UNDO') {
        undo();
    }
    else if (action.eventName === 'REDO') {
        redo();
    }
    else if (action.eventName === 'SEPARATOR_CHANGE') {
        const width = parseSeparatorWidth(action.details);
        if (width === null) return;
        restoreSeparatorWidth(width);
        applySeparator();
    }
    else if (action.eventName === 'GRID_RESIZE') {
        _performResize(parseInt(action.details, 10));
    }
    else if (action.eventName === 'Game of Life Mode Changed') {
        const snapshot = JSON.parse(action.details);
        if (snapshot.mode === 'off') {
            if (armedSimulation === 'gameOfLife') armSimulation(null);
        } else if (armedSimulation !== 'gameOfLife') {
            armSimulation('gameOfLife');
        }
        restoreGameOfLifeRules(snapshot);
    }
    else if (action.eventName === 'Chi Flow Mode Changed') {
        const snapshot = JSON.parse(action.details);
        if (snapshot.mode === 'off') {
            if (armedSimulation === 'sandpile') armSimulation(null);
        } else if (armedSimulation !== 'sandpile') {
            armSimulation('sandpile');
        }
        restoreChiFlowRules(snapshot);
    }
    else if (action.eventName === 'Erosion Mode Changed') {
        if (action.details === 'off') {
            if (armedSimulation === 'erosion') {
                pauseLife();
                armSimulation(null);
            }
        } else if (['legacy', 'channels', 'channels-solid'].includes(action.details)) {
            if (armedSimulation !== 'erosion') armSimulation('erosion');
            erosionRules.mode = action.details;
        } else if (action.details.trimStart().startsWith('{')) {
            // New recordings carry absolute rule snapshots; old mode strings above stay supported.
            const snapshot = JSON.parse(action.details);
            if (['legacy', 'channels-solid', 'channels'].includes(snapshot?.mode)) {
                if (armedSimulation !== 'erosion') armSimulation('erosion');
                erosionRules = restoreErosionRules(snapshot);
            }
        }
        updateErosionButtonUI();
    }
    else if (action.eventName === 'Gravitational Sort Mode') {
                if (action.details === 'off') {
                    if (armedSimulation === 'gravitationalSort') armSimulation(null);
                } else {
                    restoreGravityRules({direction:action.details, strength:getActiveGravityRules().strength});
                }
                gsMode = action.details;
                if (typeof updateGravitationalSortButtonUI === 'function') updateGravitationalSortButtonUI();
            }
            else if (action.eventName === 'Spiral Mode Changed') {
                if (action.details === 'off') {
                    if (armedSimulation === 'spiral') armSimulation(null);
                } else {
                    if (armedSimulation !== 'spiral') armSimulation('spiral', {spiralEntry:action.details});
                    spiralMode = action.details;
                    const rules = getActiveSpiralRules();
                    rules.method = action.details;
                    if (rules.tornadoVersion === 3) rules.tornadoFrame = 0;
                    restorePolygonFlowPhase(rules);
                }
                spiralMode = action.details;
                if (typeof updateSpiralButtonUI === 'function') updateSpiralButtonUI();
            }
            else if (action.eventName === 'Magnet Mode Changed') {
                if (action.details === 'off') {
                    if (armedSimulation === 'magnet') armSimulation(null);
                } else {
                    if (armedSimulation !== 'magnet') armSimulation('magnet');
                    magnetRules.method = action.details;
                    if(isCombinedMagnetMode(action.details))replayMagnetCombinedField=true;
                }
                magnetMode = action.details;
                if (typeof updateMagnetButtonUI === 'function') updateMagnetButtonUI();
            }
            else if (action.eventName === 'Brightness Evo Mode Changed') {
                if (action.details === 'off') {
                    if (armedSimulation === 'brightnessEvo') armSimulation(null);
                } else {
                    if (armedSimulation !== 'brightnessEvo') armSimulation('brightnessEvo');
                }
                brightnessEvoMode = action.details;
                if (typeof updateBrightnessEvoButtonUI === 'function') updateBrightnessEvoButtonUI();
            }
            else if (action.eventName === 'DLA Mode Changed') {
                if (action.details === 'off') {
                    if (armedSimulation === 'dla') armSimulation(null);
                } else {
                    if (armedSimulation !== 'dla') armSimulation('dla');
                }
                dlaMode = action.details;
                if (typeof updateDlaButtonUI === 'function') updateDlaButtonUI();
            }
            

        else if (action.eventName === 'Nudge Mode Changed') {
            selectNudgeMode(action.details);
        }
        else if (action.eventName === 'NUDGE') {
            // מפרידים בין כיוון ההזזה לשיטת המיון (אם קיימת, לטובת תאימות לאחור)
            const parts = action.details.split(' | Sort: ');
            const direction = parts[0];
            const sortMethod = parts[1];

            // מעדכנים את שיטת המיון קודם, אם היא סופקה ולא תואמת לנוכחית
            if (sortMethod && currentSortMethod !== sortMethod) {
                applySortMethod(sortMethod);
                if (typeof updateSortButtonUI === 'function') updateSortButtonUI();
            }

            if (direction === 'Brighter') {
                nudgeColors(1);
                armSimulation('nudgeBrighter');
            } else if (direction === 'Darker') {
                nudgeColors(-1);
                armSimulation('nudgeDarker');
            }
        }
        


        else if (action.eventName === 'DLA Mode Changed') {
            if (action.details === 'off') {
                if (armedSimulation === 'dla') armSimulation(null);
            } else {
                if (armedSimulation !== 'dla') armSimulation('dla');
            }
            dlaMode = action.details;
            if (typeof updateDlaButtonUI === 'function') updateDlaButtonUI();
        }

else if (action.eventName === 'Invert Colors') {
            // מפרידים את שיטת המיון מתוך פרטי הפעולה
            const parts = action.details.split('Sort: ');
            const sortMethod = parts[1];

            // מעדכנים את שיטת המיון קודם, אם היא סופקה ולא תואמת לנוכחית
            if (sortMethod && currentSortMethod !== sortMethod) {
                applySortMethod(sortMethod);
                if (typeof updateSortButtonUI === 'function') updateSortButtonUI();
            }

            invertGrid();
        }


        else if (action.eventName === 'BRUSH_CHECKPOINT') {
            const { windArtwork, generation } = JSON.parse(action.details);
            if (windArtwork && isLifePlaying && armedSimulation === 'fibonacci' && windArtwork.fibonacci.n === n) {
                const tiles = restoreIslandsBoard(n, windArtwork.board);
                boardState = tiles.map((tile, index) => ({
                    ...boardState[index], ...tile, prevK: null, animStart: 0, startDelay: 0
                }));
                restoreFibonacciState(validateFibonacciState(windArtwork.fibonacci));
                currentGenerationCount = generation;
                renderToScreen(null);
            }
            checkpointLiveSimulation();
        }
        else if (action.eventName === 'BRUSH_CONTINUE') {
            if (!action.orphanedSimulation) {
                const record = JSON.parse(action.details);
                resumeBrushCheckpoint(record);
                if (record.tool === 'wind' && isLifePlaying && simulationStartState) simulationHasBrushInput = true;
            }
        }
        else if (action.eventName === 'BRUSH_START') {
            replayBrushBefore = getCurrentState({ forHistory: true });
        }
        else if (action.eventName === 'BRUSH_END') {
            finishBrushReplay();
        }
        else if (action.eventName === 'DRAW_STROKE' || action.eventName === 'SHUFFLE_COLORS') {
            try {
                const diff = JSON.parse(action.details);
                const now = performance.now();
                let changed = action.eventName === 'SHUFFLE_COLORS';
                
                // === תיקון באג ה-Undo: שמירת מצב *לפני* שהמאקרו מצייר ===
                const beforeState = replayBrushBefore || (isLifePlaying && simulationStartState) ? null : getCurrentState({ forHistory: true });

                diff.forEach(change => {
                    const tile = boardState[change.i];
                    if (tile) {
                        tile.prevK = tile.k;
                        tile.animStart = now;
                        tile.k = change.k;
                        tile.v = change.k; 
                        tile.isGold = change.isGold === true;
                        changed = true;
                    }
                });
                
                if (action.eventName === 'DRAW_STROKE' && armedSimulation === 'contour' && contourMode === 'cracks') {
                    cracksState = queueCracksGrowth({ n, currentBoardState: boardState, currentPalette: palette(), originalPalette:C.PALETTES[activePaletteIndex].originalColors, cracksBrush:getCracksBrush(), contourRules: { ...contourRules, lineColor:'brush', material: getCracksMaterial(), growth:getCracksGrowth() } }, cracksState, diff);
                }
                if(action.eventName==='DRAW_STROKE'&&armedSimulation==='tree')treeState=queueTreeGrowth({n,currentBoardState:boardState,currentPalette:palette()},treeState,diff,getTreeRules(),getTreeBrush());
                if (action.eventName === 'DRAW_STROKE' && armedSimulation === 'fibonacci') seedFibonacciMap(getFibonacciState(), diff);
                if (changed) {
                    renderToScreen(now);
                    startAnimationLoop(); 
                    
                    // === תיקון באג ה-Undo: דחיפת המצבים להיסטוריה *אחרי* שהמאקרו צייר ===
                    if (action.eventName === 'DRAW_STROKE' && isLifePlaying && simulationStartState) simulationHasBrushInput = true;
                    if (armedSimulation === 'dla' && dlaState) syncDlaCrystalState();
                    if (beforeState) pushHistory({ before: beforeState, after: getCurrentState({ forHistory: true }) });
                    hasPerformedInitialAutofill = true;
                }
            } catch(e) { 
                console.error("Macro Draw Playback Error:", e); 
            }
        }
        


        isExecutingMacroCommand = false; // מכבים את הדגל
        if (typeof evolutionDrawer !== 'undefined') evolutionDrawer?.followMacro();
    }


        async function initializeApp() {
        // --- Safari Aggressive Zoom Protections ---        
        // מניעת זום של ספארי בלחיצה כפולה ברמת המסמך כולו
        document.addEventListener('dblclick', function(event) {
            event.preventDefault();
        }, { passive: false });

        // מניעת זום של ספארי בצביטה (Pinch to zoom)
        document.addEventListener('gesturestart', function(event) {
            event.preventDefault();
        });
        
        // ------------------------------------------

        const splashScreen = document.getElementById('splashScreen'), splashText = document.getElementById('splashText');
        const openingResumeMode = resetOpeningMode || takeOpeningUpdateMode();
        const intro = initializeIntroPreferences();
        const directStartup = startupSettings.skipOpeningChoice === true && !openingResumeMode;
        const resumedApp = openingResumeMode ? document.getElementById('appContainer') : null;
        if (resumedApp) {
            resumedApp.inert = true;
            splashScreen.style.zIndex = '1200';
        }
        dom.btnContour.querySelector('.contour-cracks-icon').setAttribute('d', CRYSTAL_PATHS_ICON_PATH);
        initializeLanguage();
        onLanguageChange(updateAllUIText);
        macroActivity = createMacroActivity({ board: dom.board, getText, getLang: getCurrentLang,
            getActiveModeIcon: () => {
                const owner = layoutOwner(activeLayoutMode());
                return owner ? document.getElementById(MODE_FAMILIES[owner].button)?.querySelector('[data-mode-layout-icon]') : null;
            },
            readState: () => ({ loaded: isMacroLoaded, playing: isMacroPlaying, lifePlaying: isLifePlaying,
                simulation: armedSimulation === 'polyrhythm' && polyrhythmState?.presetIndex!==undefined ?
                    (polyrhythmUnifiedBlockGroup(polyrhythmState.presetIndex)==='circles' ? 'polyrhythmCircles' : 'polyrhythmSquares') :
                    armedSimulation === 'fibonacci' ? activeEvolutionControl() :
                    armedSimulation === 'gravitationalSort' && gsMode === 'pinwheel' ? 'geometric-pinwheel' :
                    armedSimulation === 'ink' || !activeVorticesMode() ? armedSimulation : 'vortices-'+activeVorticesMode(), generation: currentGenerationCount, boardSize:n,
                geometricFlowIcon: armedSimulation === 'gravitationalSort' && usesExpandedGeometricFlow()
                    ? ({turbine2:'iconSpiralTurbine2', black_hole:'iconSpiralBlackHole'})[gsMode] : undefined,
                queue: macroQueue, index: currentMacroStep, fullscreen: isMacroFullscreen }) });
        onLanguageChange(updateNudgeButtonUI);
        onLanguageChange(updateContourButtonUI);
        updateNudgeButtonUI();
        
        // Phase 1 Addition: Add adaptColors to the context for modals
        treeGrowthDebug=createTreeGrowthDebug({host:dom.board.parentElement,getText});
        onLanguageChange(updateTreeGrowthDebug);
        softBloom = createSoftBloom(dom.boardCanvas, document.getElementById('boardBloom'));
        softBloom.setIntensity(softBloomIntensity);
        softBloom.setEnabled(isSoftBloom);
        function playIntroEvolution(simulation, select) {
            if (isMacroLoaded || isMacroPlaying || isExecutingMacroCommand || (isLifePlaying && armedSimulation === 'breathe')) return;
            if (isLifePlaying && !matchesEvolutionControl(simulation)) pauseLife();
            select();
            if (matchesEvolutionControl(simulation) && !isLifePlaying) togglePlayPauseLife();
        }
        let introAnchorSelections = 0;
        function selectIntroAnchor() {
            const colors = palette();
            selectedColorIndex = norm(Math.max(0, magnetAnchorIndex(colors, magnetRules, C.PALETTES[activePaletteIndex].originalColors)));
            selectedColor = colors[selectedColorIndex];
            isRainbowModeActive = false;
            if (!isBrushModeOn) setBrushMode(true, true);
            updateGlowEffect();
            updateColorPickerButtonUI();
            introAnchorSelections++;
        }
        function revealIntroControl(button) {
            for (let i = 0; i < 3 && button.hasAttribute('data-evolution-page-hidden'); i++) evolutionDrawer.swipePage(-1);
        }
        const startupIntro = createStartupIntro({
            board: dom.board, controls: dom.controlsContainer, sort: dom.btnCycleSort, gravity: dom.btnGravitationalSort,
            chi: dom.btnSandpile, magnet: dom.btnMagnetModes, brush: dom.btnColorPicker,
            brightness: dom.btnBrightnessEvo, play: dom.btnPlayPauseLife,
            palette: dom.btnPalette, invert: dom.btnInvert, random: dom.btnRandom, undo: dom.btnUndo,
            actionIcons: {
                animate: dom.btnSandpile.querySelector('svg'), gravity: document.getElementById('iconGsUp'),
                magnet: document.getElementById('iconModeFieldCosmicMagnet'), life: dom.btnGameOfLife.querySelector('svg'),
                brightness: dom.btnBrightnessEvo.querySelector('svg')
            },
            prepare: () => {
                if (windMode) setWindMode(false);
                if (!isSimModeActive) toggleSimMode({ immediate: true });
            },
            startChiFlow: () => playIntroEvolution('sandpile', () => {
                if (armedSimulation !== 'sandpile') armSimulation('sandpile');
                if (tutorialChiFlowElectric) return;
                tutorialChiFlowElectric = true;
                updateChiFlowButtonUI();
                recordLiveSimulationRules('sandpile');
            }),
            startGravity: () => playIntroEvolution('gravitationalSort', () => cycleGravitationalSortMode('up')),
            startMagnet: () => playIntroEvolution('magnet', () => {
                if (armedSimulation !== 'magnet') cycleMagnetMode();
            }),
            selectAnchor: selectIntroAnchor,
            startLife: () => playIntroEvolution('gameOfLife', () => {
                if (armedSimulation !== 'gameOfLife') cycleGameOfLifeMode();
            }),
            startBrightness: () => playIntroEvolution('brightnessEvo', () => {
                if (armedSimulation !== 'brightnessEvo' || brightnessEvoMode === 'off') cycleBrightnessEvoMode();
                else if (brightnessEvoMode === 'contrast') {
                    if (isLifePlaying) cycleBrightnessEvoMode();
                    else {
                        armSimulation(null);
                        cycleBrightnessEvoMode();
                    }
                }
            }),
            switchToContrast: () => playIntroEvolution('brightnessEvo', () => {
                if (armedSimulation !== 'brightnessEvo') cycleBrightnessEvoMode();
                if (brightnessEvoMode === 'brightness') cycleBrightnessEvoMode();
            }),
            revealControl: revealIntroControl,
            onComplete: () => {
                if (isMacroLoaded || isMacroPlaying) stopMacro();
                pauseLife();
                resetArmedState();
                cycleMemory.clear();
                cycleMemoryAfterReplay = false;
                resetAllEvolutionCycles();
                currentGenerationCount = 0;
                armSimulation('gravitationalSort', { gravityEntry: gravityCycle[0] });
                revealIntroControl(dom.btnGravitationalSort);
            },
            onEnd: () => {
                if (!tutorialChiFlowElectric) return;
                tutorialChiFlowElectric = false;
                updateChiFlowButtonUI();
                recordLiveSimulationRules('sandpile');
            },
            getText, read: () => ({
                simulation: activeEvolutionControl(), sort: currentSortMethod, playing: isLifePlaying,
                electric: tutorialChiFlowElectric, gravityDirection: gsMode,
                anchorSelections: introAnchorSelections, brightness: brightnessEvoMode, palette: activePaletteIndex,
                drawing: artRecipeLog.findLastIndex(line => line.includes(' DRAW_STROKE -> ')),
                invert: artRecipeLog.findLastIndex(line => line.includes(' Invert Colors -> ')),
                random: artRecipeLog.findLastIndex(line => line.endsWith(' -- -> Palette Randomized')),
                undo: artRecipeLog.findLastIndex(line => line.includes(' UNDO -> '))
            })
        });
        const canStartTutorial = () => canInitializeEvolutionBoard() && !isAnimating && !isBreathing && !startupIntro.active();
        function openStartupTutorial() {
            if (!canStartTutorial()) return;
            modals.closeHelpModal();
            dom.technicianDialog.close();
            initializeTutorialBoard();
            startupIntro.start();
        }
        const contextForModals = {
            canStartTutorial, openStartupTutorial,
            pauseSimulationForHelp: () => {
                if (!isMacroLoaded && !isMacroPlaying && !isExecutingMacroCommand) pauseLife();
            },
            isStartupIntroActive: startupIntro.active,
            canBrowseEvolutionPreset: simulation => ['gameOfLife','sandpile'].includes(simulation) &&
                isSimModeActive && armedSimulation === simulation && !isBreathing &&
                !isMacroLoaded && !isMacroPlaying && !isExecutingMacroCommand,
            refreshProfiles: () => settingsProfiles?.refresh(),
            getPulseEmissionInterval: () => pulseRules.emissionInterval,
            setPulseEmissionInterval,
            getPulseCollisionNeighborMode: () => pulseNeighborPreference(pulseRules.collisionNeighborMode),
            setPulseCollisionNeighborMode,
            getTuringRuntimeHistory: () => turingRuntimeHistoryEnabled,
            setTuringRuntimeHistory,
            getPulseVisibility: () => pulseRules.showPulses,
            setPulseVisibility,
            refreshLuminanceAnchor: () => luminanceAnchorPreference?.refresh(),
            syncLuminanceAnchor: () => {
                luminanceAnchorPreference?.sync();
                updateBrushAnchorIndicator();
            },
            isSimulationMode: () => isSimModeActive,
            isEvolutionOrientedLayout: () => evolutionOrientedLayout,
            SORT_MODES,
            getRelativeSeparatorMode: () => isRelativeSeparatorMode,
            getRelativeSeparatorLevel: () => isRelativeSeparatorMode ? selectedRelativeSeparator : relativeSeparatorLevel(separatorPx),
            getRelativeSeparatorWidths: () => RELATIVE_SEPARATOR_LEVELS.map(level => relativeSeparatorWidth(n, dom.boardCanvas.clientWidth, level)),
            setRelativeSeparatorMode: (enabled, level = selectedRelativeSeparator) => {
                if (isMacroLoaded || isMacroPlaying || isExecutingMacroCommand || !RELATIVE_SEPARATOR_LEVELS.includes(level)) return false;
                if (!enabled && !isRelativeSeparatorMode) return true;
                performAction(() => {
                    const before = separatorPx;
                    if (enabled) {
                        if (!isRelativeSeparatorMode) separatorBeforeRelative = { width: separatorPx, snapshot: separatorIsSnapshot };
                        isRelativeSeparatorMode = true;
                        selectedRelativeSeparator = level;
                        separatorIsSnapshot = false;
                    } else {
                        isRelativeSeparatorMode = false;
                        separatorPx = separatorBeforeRelative.width;
                        separatorIsSnapshot = separatorBeforeRelative.snapshot;
                    }
                    applySeparator();
                    if (separatorPx !== before) window.logArtEvent('SEPARATOR_CHANGE', separatorPx);
                });
                return true;
            },
            getSeparatorCycle: () => [...separatorCycle],
            getAvailableSeparatorWidths: () => [...separatorAvailability().widths],
            setSeparatorCycle: values => {
                const normalized = normalizeSeparatorCycle(values);
                if (!normalized || isMacroLoaded || isMacroPlaying || isExecutingMacroCommand) return false;
                separatorCycle = normalized;
                settingsProfiles?.scheduleCapture();
                return true;
            },
            getSortCycleMethods: () => [...sortCycleMethods],
            saveSortCycleMethods: methods => {
                sortCycleMethods = normalizeSortCycle(methods);
                return persistSortCycle(sortCycleMethods);
            },
            dom, C, getText, getCurrentLang, performAction, getSymmetricIndices, applyActionToTiles,
            getNudgeSettings: () => ({ intervalMs: getNudgeTiming().intervalMs, auto: nudgeAuto }),
            isNudgeReplayActive: () => isMacroLoaded,
            getNudgeSettingsMode: () => armedSimulation === 'nudgeDarker' ? 'nudgeDarker' : 'nudgeBrighter',
            setNudgeSettingsMode: mode => {
                if (!isNudgeSimulation() || armedSimulation === mode || isMacroLoaded || isMacroPlaying || isExecutingMacroCommand) return;
                selectNudgeMode(mode);
                rememberCurrentCycle();
                window.logArtEvent('Nudge Mode Changed', mode);
            },
            setNudgeInterval, setNudgeAuto, persistNudgeSettings,
            resetWorkspaceSettings: () => settingsProfiles.resetToDefaults(),
            getStartupSettings: () => ({ ...startupSettings }),
            getStartupProfile: loadStartupProfile,
            saveStartupProfile,
            getDefaultStartupSettings: () => settingsProfiles.defaults().settings.startup,
            getDefaultChiFlowCycle: () => {
                const defaults = settingsProfiles.defaults();
                return { slots: defaults.settings.cycles.chiFlow, sources: defaults.identity.chiFlow.sources };
            },
            saveStartupSettings: (settings) => {
                const normalized = normalizeStartup(settings);
                const persisted = persistStartup(normalized);
                startupSettings = normalized;
                document.getElementById('openingChoiceToggle').checked = normalized.skipOpeningChoice !== true;
                return persisted;
            },
            getCurrentStartupSettings: () => ({
                skipOpeningChoice: startupSettings.skipOpeningChoice === true,
                paletteName: C.PALETTES[activePaletteIndex].originalName,
                boardSize: n, separatorPx: isRelativeSeparatorMode ? selectedRelativeSeparator : relativeSeparatorLevel(separatorPx), sortMethod: currentSortMethod,
                fill: startupSettings.fill, brushSize,
                brushMode: isContinuousBrushOn ? 'continuous' : isBrushModeOn ? 'paint' : 'copy',
                brushColor: isRainbowModeActive ? 'rainbow' : selectedColor === sortColorsArray(palette(), 'luminance')[0] ? 'darkest' :
                    selectedColor === sortColorsArray(palette(), 'luminance').at(-1) ? 'lightest' : 'none',
                symmetry: symmetryMode, interfaceMode: isSimModeActive ? 'simulation' : 'creative'
            }),
            getInterfaceZoom: () => interfaceZoom,
            setInterfaceZoom: value => {
                interfaceZoom = saveInterfaceZoom(value);
                updateLayout();
            },
            getSimulationInit: () => ({ ...simulationInitSettings }),
            getSoftBloomIntensity: () => softBloomIntensity,
            previewSoftBloomIntensity: value => {
                softBloom.setIntensity(value);
                softBloom.draw();
            },
            setSoftBloomIntensity: value => {
                softBloomIntensity = normalizeBloomIntensity(value);
                softBloom.setIntensity(softBloomIntensity);
                softBloom.draw();
                settingsProfiles?.scheduleCapture();
            },
            getSoftBloom: () => isSoftBloom,
            setSoftBloom: value => {
                isSoftBloom = Boolean(value);
                softBloom.setEnabled(isSoftBloom);
                renderToScreen(null);
                settingsProfiles?.scheduleCapture();
            },
            getRememberEvolutionModes: () => cycleMemory.enabled(),
            setRememberEvolutionModes: value => {
                cycleMemory.setEnabled(value);
                if(!isMacroLoaded&&!isMacroPlaying)cycleMemoryAfterReplay=false;
                rememberCurrentCycle();refreshCycleIcons();
            },
            getMagnetAnchorLimit: () => magnetAnchorLimit,
            magnetAnchorLimits: MAGNET_ANCHOR_LIMITS,
            setMagnetAnchorLimit: (value, { record = true } = {}) => {
                const next = validateMagnetAnchorLimit(value);
                if (next === magnetAnchorLimit) return;
                magnetAnchorLimit = next;
                if (record && !isMacroLoaded && !isMacroPlaying && !isExecutingMacroCommand) recordLiveSimulationRules('magnet');
            },
            getMacroActivity: () => macroActivity.enabled(),
            setMacroActivity: value => macroActivity.setEnabled(value),
            getSmoothRendering: () => isSmoothRendering,
            isSmoothDisplayAvailable: () => isSmoothDisplayAvailable(n, separatorPx),
            setSmoothRendering: value => {
                isSmoothRendering = Boolean(value);
                persistSmoothRendering(isSmoothRendering);
                renderToScreen(performance.now());
            },
            saveSimulationInit: (settings) => {
                const persisted = persistSimInit(settings);
                simulationInitSettings = { ...settings };
                return persisted;
            },
            getN: () => n, isBreathing: () => isBreathing, isLifePlaying: () => isLifePlaying,
            _performResize, resizeBoard, animateBoardTransition,
            setColorPickerPage: (p) => { colorPickerPage = p; }, getColorPickerPage: () => colorPickerPage,
            getActivePaletteIndex: () => activePaletteIndex, getPaletteColors: palette, createRainbowIconSVG, navigateColorPages,
            isSelectingMacroPalette: () => isSelectingMacroPalette,
            cancelMacroPaletteSelection: () => { isSelectingMacroPalette = false; },
            setSelectedColor: (c) => { 
                selectedColor = c; 
                selectedColorIndex = c ? palette().indexOf(c) : -1;
            },
            setIsRainbowModeActive: (b) => { isRainbowModeActive = b; },
            isRainbowModeActive: () => isRainbowModeActive,
            updateGlowEffect, updateColorPickerButtonUI,
            paletteLen, getSelectedColorIndex: () => selectedColorIndex,
            getBrush: () => ({ size: brushSize, shape: brushShape }),
            getDrawerName: index => evolutionDrawer.getDrawerName(index),
            getCustomDrawerName: index => evolutionDrawer.getCustomDrawerName(index),
            setDrawerName: (index, name, options) => evolutionDrawer.setDrawerName(index, name, options),
            setBrush: ({ size, shape }) => {
                if (!BRUSH_SIZES.includes(size) || !BRUSH_SHAPES.includes(shape)) throw new RangeError('Invalid brush');
                brushSize = size; brushShape = shape; settingsProfiles?.scheduleCapture();
            },
            switchToPalette: index => switchToPalette(index, { adapt: true }),
            getAdjacentPaletteIndex: backwards => backwards
                ? getPrevPaletteIndex(activePaletteIndex)
                : getNextPaletteIndex(activePaletteIndex),
            getGameOfLifeRules: () => gameOfLifeRules, setGameOfLifeRules: setPersonalGameOfLifeRules,
            getGameOfLifeCycle: () => ({ slots: gameOfLifeCycle.map(cloneGameOfLifeRules), sources: [...gameOfLifeSources], yoursRules: cloneGameOfLifeRules(personalGameOfLifeRules), index: ['personal', 'shuffle', 'coral'].indexOf(gameOfLifeMode) }),
            setGameOfLifeCycle: (slots, index, sources, yoursRules, genetics = gameOfLifeRules.genetics || 'rgb', deadColor = gameOfLifeRules.deadColor || 'current') => {
                if (!['rgb', 'palette-order'].includes(genetics)) throw new Error('Invalid Game of Life genetics');
                if (!['current', 'luminance'].includes(deadColor)) throw new Error('Invalid Game of Life dead color');
                if (genetics === 'palette-order') gameOfLifeRules.genetics = genetics;
                else delete gameOfLifeRules.genetics;
                if (deadColor === 'luminance') gameOfLifeRules.deadColor = deadColor;
                else delete gameOfLifeRules.deadColor;
                setGameOfLifeCycle(slots, index, sources, yoursRules);
            },
            getGravitationalSortRules: () => gravitationalSortRules.direction === 'pinwheel'
                ? { ...gravitationalSortRules, direction: gravityCycle[0] } : gravitationalSortRules,
            getGravityCycle: () => gravityCycle,
            saveGravitySettings: (rules, modes) => {
                if (isMacroLoaded || isMacroPlaying || isExecutingMacroCommand) return false;
                if (modes) {
                    const enabled = saveGravityCycle(modes);
                    if (!enabled.length) return false;
                    gravityCycle = enabled;
                } else if (armedSimulation !== 'gravitationalSort' || activeLayoutMode() !== rules.direction) return false;
                const {direction, strength} = rules;
                const changedDirection = armedSimulation !== 'gravitationalSort' || gsMode !== direction;
                if (changedDirection || gravitationalSortRules.strength !== strength || rules.lineStrength !== undefined) {
                    if (changedDirection) delete rules.polygonFlowPhase;
                    delete rules.lineStrength;
                    if (armedSimulation !== 'gravitationalSort') armSimulation('gravitationalSort', {gravityEntry:direction});
                    gsMode = direction;
                    gravitationalSortRules = rules;
                    if (changedDirection) rememberCurrentCycle();
                    recordLiveSimulationRules('gravitationalSort');
                }
                updateGravitationalSortButtonUI();
                persistWorkspaceSettings(getWorkspaceSettings());
                settingsProfiles?.scheduleCapture();
                return true;
            },

            getErosionRules: () => ({ ...erosionRules }),
            canEditErosion: () => !isBreathing && !isMacroLoaded && !isMacroPlaying,
            getPaletteLength: () => palette().length,
            getDefaultErosionRules: () => settingsProfiles.defaults().settings.rules.erosion,
            saveErosionRules: rules => {
                if (isBreathing || isMacroLoaded || isMacroPlaying) return false;
                erosionRules = restoreErosionRules(rules);
                updateErosionButtonUI();
                persistWorkspaceSettings(getWorkspaceSettings());
                window.logArtEvent('Erosion Mode Changed', JSON.stringify(getErosionRecordingRules()));
                settingsProfiles?.scheduleCapture();
                return true;
            },
            getEvolutionTuning: () => ({ ...structuredClone(evolutionTuning), fibonacci: {
                colorAdvance: normalizeFibonacciColorAdvance(fibonacciState?.colorAdvance) ?? fibonacciColorAdvance,
                smartSources: fibonacciSmartSources, sourceCount: fibonacciSourceCount,
                ...(fibonacciState?.mode === 'corners' ? { roundness: fibonacciState.roundness ?? 0 } : {}),
                ...(fibonacciState?.mode === 'bloom' ? { rotation: getBloomRotation(fibonacciState) } : {}),
                ...(isRecursiveFibonacciMode(fibonacciState?.mode)
                    ? fibonacciState.recursiveSettings ?? fibonacciRecursiveSettings
                    : fibonacciState?.map?.settings ??
                        (fibonacciState?.mode === 'crystal' ? fibonacciState.crystalSettings ?? CLASSIC_CRYSTAL_SETTINGS : fibonacciCrystalSettings))
            } }),
            getEvolutionTuningMode: simulation => ({ brightnessEvo: brightnessEvoMode, breathe: breatheEvoMode, dla: dlaMode, fibonacci: fibonacciState?.mode, islands: islandsSession?.mode === 'oil' ? 'oil' : 'classic' })[simulation],
            getIslandsOilSettings: () => islandsSession?.oilRules ?? oilRules,
            saveIslandsSettings,
            getPatternSettingsModes: mode => (experimentalSimulations.visible('patternsCombined') && TESSELLATION_MODES.includes(mode)
                ? TESSELLATION_MODES : [mode]).map(id => PATTERN_EVOLUTIONS.find(pattern => pattern.id === id)).filter(Boolean),
            getPatternSettings: mode => {
                if (mode === 'golden-waves') return {smartSources:fibonacciSmartSources, sourceCount:fibonacciSourceCount};
                if (isRecursiveFibonacciMode(mode)) return {...fibonacciRecursiveSettings, roundness:fibonacciCornerRoundness};
                if (mode === 'bloom') return {rotation:fibonacciBloomRotation};
                return mode === 'crystal' ? fibonacciCrystalSettings : fibonacciMapSettings[mode];
            },
            getTuningPaletteSize: paletteLen,
            getEvolutionTuningTrigger: simulation => simulation === 'fibonacci'
                ? PATTERN_EVOLUTIONS.find(({ id }) => id === activeEvolutionControl())?.button : undefined,
            canEditEvolutionTuning: simulation => armedSimulation === simulation && experimentalSimulations.visible(activeEvolutionControl()) && !isBreathing && !isMacroLoaded && !isMacroPlaying,
            saveEvolutionTuning: (simulation, draft, mode, patternDrafts) => simulation === 'fibonacci'
                ? saveFibonacciSettings(draft, mode, patternDrafts) : saveEvolutionTuning(simulation, draft, mode),
            getDlaRules: () => dlaRules, setDlaRules: (r) => { dlaRules = r; },
            canEditCracksSettings: () => armedSimulation === 'contour' && contourMode === 'cracks' && !isBreathing && !isMacroLoaded && !isMacroPlaying,
            getCracksSettings: () => ({ ...getCracksMaterial(), ...(cracksState && cracksState.version<3 ? DEFAULT_CRACKS_GROWTH : getCracksGrowth()), ...(cracksState && cracksState.version<3 ? {enabled:false} : {}) }),
            saveCracksSettings,
            isContourReplayActive: () => isMacroLoaded,
            getContourRules: () => ({ ...contourActionRules }),
            setContourRules: rules => {
                if(isMacroLoaded)return;
                contourActionRules=validateContourActionRules(rules);
                showContourBrushAnchor = isSimModeActive && !armedSimulation;
                luminanceAnchorPreference?.sync();
                updateBrushAnchorIndicator();
                persistWorkspaceSettings(getWorkspaceSettings());
                settingsProfiles?.scheduleCapture();
            },

spiralRules,
getSpiralRules: () => activeEvolutionControl() === 'spiral'
    ? { ...spiralRules, method: currentCycleMode('spiral') } : spiralRules,
getGeometricFlowCycle: effectiveGeometricFlowCycle,
getDefaultGeometricFlowCycle: () => usesExpandedGeometricFlow() ? EXPANDED_GEOMETRIC_FLOW_CYCLE : DEFAULT_GEOMETRIC_FLOW_CYCLE,
usesExpandedGeometricFlow,
saveGeometricFlowCycle: (modes) => {
    if (isMacroLoaded || isMacroPlaying || isExecutingMacroCommand) return false;
    if (usesExpandedGeometricFlow()) return true;
    const ordered = orderGeometricFlowModes(modes);
    if (!ordered.length) return false;
    geometricFlowCycle = ordered;
    persistGeometricFlowCycle(ordered);
    updateSpiralButtonUI();
    return true;
},
syncSpiralModeFromModal: (method) => {
    if (activeEvolutionControl() === 'spiral' && currentCycleMode('spiral') === method) return;
    selectGeometricFlowMode(method);
},

syncMagnetFromModal: (method, anchorIndex) => {
    if (armedSimulation !== 'magnet') armSimulation('magnet');
    magnetMode = method;
    magnetRules.method = method;
    magnetRules.anchorColorIndex = anchorIndex;
    updateMagnetButtonUI();
    recordLiveSimulationRules('magnet');
},

getChiFlowRules: () => chiFlowRules, setChiFlowRules: setPersonalChiFlowRules,
getChiFlowCycle: () => ({ slots: chiFlowCycle.map(cloneChiFlowRules), sources: [...chiFlowSources], yoursRules: cloneChiFlowRules(personalChiFlowRules), index: ['personal', 'ripples', 'nova'].indexOf(chiFlowMode) }),
setChiFlowCycle,
getTuringRules: () => turingRules, setTuringRules: (r) => { turingRules = r; recordLiveSimulationRules('turing'); },
getMagnetRules: () => magnetRules, 
setMagnetRules: (r) => { magnetRules = r; },



            handleSaveSettings, handleSaveProject, handleLoadProject, onProjectFileSelected, resetArtRecipeLog, exportArtRecipeLog,
            pointerState,
            resetWasLongPress,
downloadImage: shareOrDownloadImage,
            // startBreatheAnimation is removed
            adaptColors, needsColorAdaptation,
applySortMethod,
        };
        modals = initializeModals(contextForModals);
        const armOpeningChoice = initializeOpeningChoice({
            onEvolve: () => initializeEvolutionBoard({ randomize: true, immediate: true, fromOpeningChoice: true }),
            onCreate: () => { if (isSimModeActive) toggleSimMode({ immediate: true }); },
            getMode: () => isSimModeActive ? 'evolve' : 'create',
            canReopen: canInitializeEvolutionBoard,
            getEnabled: () => startupSettings.skipOpeningChoice !== true,
            setEnabled: enabled => {
                startupSettings = normalizeStartup({ ...startupSettings, skipOpeningChoice: !enabled });
                persistStartup(startupSettings);
                settingsProfiles?.scheduleCapture();
            }
        });
        initializeSimulationTheme();
        
        activePaletteIndex = resolveStartupPaletteIndex(startupSettings.paletteName);
        if (resetFromOpeningEvolution) activePaletteIndex = resolveOpeningEvolutionPalette(activePaletteIndex);
        n = startupSettings.boardSize;
        updateLayout();
        separatorPx = fitStartupSeparator(n, startupSettings.separatorPx, dom.boardCanvas.clientWidth);
        separatorBeforeRelative = { width: separatorPx, snapshot: false };
        selectedRelativeSeparator = relativeSeparatorLevel(startupSettings.separatorPx);
        currentSortMethod = startupSettings.sortMethod;
        updateSortButtonUI();
        brushSize = startupSettings.brushSize;

        symmetryMode = startupSettings.symmetry;
        isRainbowModeActive = startupSettings.brushColor === 'rainbow';
        const brightnessOrder = sortColorsArray(palette(), 'luminance');
        const darkestIndex = palette().indexOf(brightnessOrder[0]);
        const lightestIndex = palette().indexOf(brightnessOrder.at(-1));
        selectedColorIndex = startupSettings.brushColor === 'first' ? 0 : startupSettings.brushColor === 'darkest' ? darkestIndex :
            startupSettings.brushColor === 'lightest' ? lightestIndex : -1;
        selectedColor = selectedColorIndex >= 0 ? palette()[selectedColorIndex] : null;
        initializeBoardAndCanvas(true);
        if (startupSettings.fill === 'random') fillRandom();
        else {
            if (startupSettings.fill === 'seed') applyInitialPattern();
            const initialIndex = startupSettings.fill === 'light' ? lightestIndex : darkestIndex;
            boardState.forEach(tile => {
                if (!tile.isGold) { tile.k = initialIndex; tile.v = initialIndex; }
            });
        }
        hasPerformedInitialAutofill = true;
        applySeparator();
        updateUndoRedoButtons();
        setBrushMode(startupSettings.brushMode !== 'copy', startupSettings.brushMode === 'continuous');
        if (!resetOpeningMode && startupSettings.interfaceMode === 'simulation') toggleSimMode({ immediate: directStartup });
        updateSymmetryUI();
updateBrightnessEvoButtonUI();
        updateBreatheEvoButtonUI(); // Add this
        updateColorPickerButtonUI();
        updateGlowEffect();
        updateLayout();
        updateAllUIText();
        const importedPreferences = loadWorkspaceSettings();
        if (importedPreferences) {
            // The selected profile or existing device settings own these preferences on opening.
            const { simulationPreferences, ...workspacePreferences } = importedPreferences;
            applyWorkspacePreferences(workspacePreferences, { startup: true });
        }
        isSmoothRendering = loadSmoothRendering(importedPreferences?.smoothing.display ?? DEFAULT_SMOOTH_RENDERING);
        document.getElementById('smoothRenderingToggle').checked = isSmoothRendering;
        renderToScreen(null);
        settingsProfiles = initializeProfileControls({
            capture: captureProfileSettings,
            exportSettings: (snapshot, index) => saveArtRecipeFile(new File(
                [serializeProfileFile(snapshot)], `FYI_Profile_${index + 1}_settings.txt`, { type: 'text/plain' })),
            apply: (snapshot, options) => importWorkspaceSettings(snapshot.settings, snapshot.identity, options),
            canUse: () => !isMacroLoaded && !isMacroPlaying && !isExecutingMacroCommand,
            getText
        });
        luminanceAnchorPreference=createLuminanceAnchorPreference({
            input:document.getElementById('luminanceAnchorToggle'),
            read:()=>({magnet:magnetRules.anchorColor==='luminance',life:gameOfLifeRules.deadColor==='luminance',contour:contourActionRules.lineColor==='luminance'}),
            canChange:()=>!isMacroLoaded&&!isMacroPlaying&&!isExecutingMacroCommand,
            apply:(enabled,{startup})=>{
                if(enabled){magnetRules.anchorColor='luminance';gameOfLifeRules.deadColor='luminance';}
                else{delete magnetRules.anchorColor;magnetRules.anchorColorIndex=-1;delete gameOfLifeRules.deadColor;}
                contourActionRules={...contourActionRules,lineColor:enabled?'luminance':'darkest'};
                updateBrushAnchorIndicator();
                if(!startup){
                    recordLiveSimulationRules('magnet');recordLiveSimulationRules('gameOfLife');
                    persistWorkspaceSettings(getWorkspaceSettings());settingsProfiles?.scheduleCapture();
                }
            }
        });
        luminanceAnchorPreference.restore();
        inkSettingsUI=createInkSettingsDialog({getRules:getInkRules,saveRules:saveInkSettings,getText,getLang:getCurrentLang,onLanguageChange});
        const vorticesCycleUI=createVorticesCycleDialog({
            getModes:effectiveCircularCycle,
            getAvailableModes:()=>usesExpandedGeometricFlow() ? EXPERIMENT_CIRCULAR_SETTINGS : CIRCULAR_TOOLBAR_MODES,
            canEditMembership:()=>!usesExpandedGeometricFlow(),
            getDefaultModes:()=>usesExpandedGeometricFlow() ? EXPERIMENT_CIRCULAR_CYCLE : settingsProfiles.defaults().settings.simulationPreferences.circularCycle,
            getActiveMode:activeVorticesMode,
            saveModes:(enabledModes, selectedMode)=>{
                if(!canEditVorticesCycle())return false;
                if (!usesExpandedGeometricFlow()) {
                    vorticesEnabledModes=enabledModes;
                    persistVorticesCycle(enabledModes);
                }
                if (selectedMode && selectedMode !== activeVorticesMode()) selectVorticesMode(selectedMode);
                updateInkButtonUI();
                persistWorkspaceSettings(getWorkspaceSettings());
                settingsProfiles?.scheduleCapture();
                return true;
            },
            getText,getLang:getCurrentLang,onLanguageChange
        });
        dom.btnPolyrhythmCircles.append(dom.btnPolyrhythm.querySelector('svg').cloneNode(true));
        const polyrhythmSettingsUI=createPolyrhythmSettingsDialog({
            getCycle:()=>{
                const control=activePolyrhythmControl();
                const group=polyrhythmUnifiedBlockGroup(polyrhythmIndex);
                return {slots:polyrhythmSlots,index:polyrhythmIndex,
                    modes:POLYRHYTHM_CYCLE.filter(index=>polyrhythmUnifiedBlockGroup(index)===group),
                    titleKey:group==='circles' ? 'polyrhythm_circles' : 'polyrhythm_squares',
                    membershipKey:control==='polyrhythmCircles' ? 'enabledInDualMode' : 'enabled',blockGroups:polyrhythmBlockGroups};
            },saveCycle:savePolyrhythmSettings,
            iconButton:dom.btnPolyrhythm,getText,getLang:getCurrentLang,onLanguageChange
        });
        treeSettingsUI=createTreeSettingsDialog({getRules:getTreeRules,getModes:()=>evolutionPreviewCycle('tree'),
            getRulesForMode:mode=>treeModeRules(treeRules,mode),saveRules:saveTreeSettings,canOpen:()=>experimentalSimulations.visible('tree')&&armedSimulation==='tree'&&!isBreathing&&!isMacroLoaded&&!isMacroPlaying,getText,getLang:getCurrentLang,onLanguageChange,button:dom.btnTree});
        pulseSettingsUI=createPulseSettingsDialog({getCycle:getPulseSettingsCycle,getBehavior:()=>pulseSlotControls(pulseRules),getControlPresets:()=>pulseControlPresets,getPaletteSize:paletteLen,
            saveCycle:savePulseSettings,iconButton:dom.btnPulseSparks,getText,getLang:getCurrentLang,onLanguageChange});
        networkSettingsUI=createNetworkSettingsDialog({getRules:getNetworkRules,saveRules:saveNetworkSettings,iconButton:dom.btnNetwork,getText,getLang:getCurrentLang,onLanguageChange});
        cymaticsSettingsUI=createCymaticsSettingsDialog({getRules:getCymaticsRules,getFrequencies:()=>cymaticsFrequencies,getStrengths:()=>cymaticsStrengths,saveRules:saveCymaticsSettings,
            getCycle:()=>modeLayout ? null : resonanceCycle,
            saveCycle:modes=>{
                if(activeEvolutionControl()!=='cymatics'||isMacroLoaded||isMacroPlaying||isExecutingMacroCommand)return false;
                const ordered=orderResonanceCycle(modes);
                resonanceCycle=ordered;
                persistResonanceCycle(ordered);
                updateCymaticsButtonUI();
                persistWorkspaceSettings(getWorkspaceSettings());
                settingsProfiles?.scheduleCapture();
                return true;
            },
            canEdit:()=>armedSimulation==='cymatics'&&!isBreathing&&!isMacroLoaded&&!isMacroPlaying&&!isExecutingMacroCommand,
            getMaps:()=>modeLayout ? [activeLayoutMode()] : RESONANCE_MAPS,
            getTrigger:()=>{
                const owner = layoutOwner(activeLayoutMode());
                return owner ? document.getElementById(MODE_FAMILIES[owner].button) : dom.btnCymatics;
            },
            getText,getLang:getCurrentLang,onLanguageChange});
        refreshExperimentalSimulationControls = initializeExperimentalSimulationControls({flags:experimentalSimulations,getText,onLanguageChange,
            canChange:()=>!isMacroLoaded&&!isMacroPlaying&&!isExecutingMacroCommand,
            onChange:(id,enabled)=>{
                if (id==='polyrhythmCircles') {
                    prepareStrip.close({immediate:true});
                    cycleMemory.clearPreview('polyrhythm');
                    cycleMemory.clearPreview('polyrhythmCircles');
                    if (enabled) evolutionSlots=placePolyrhythmCircles(evolutionSlots);
                    if (armedSimulation==='polyrhythm') rememberCurrentCycle();
                    updatePolyrhythmButtonUI();
                } else if(!enabled)disarmHiddenExperiment(id);
                if (id==='expandedGeometricFlow' || id==='spiral') {
                    prepareStrip.close({immediate:true});
                    cycleMemory.clearPreview('spiral');
                    cycleMemory.clearPreview('ink');
                    updateGravitationalSortButtonUI();
                }
                const restoredPatterns = id==='patternsCombined' && !enabled && restoreSeparatePatternSlots();
                updateInkButtonUI();
                evolutionDrawer?.applyLayout();
                if(id==='tree'){
                    prepareStrip.close({immediate:true});
                    if(!enabled){cycleMemory.clearPreview('tree');document.getElementById('treeSettingsDialog')?.close();}
                    updateTreeButtonUI();
                }
                if(id==='treeVariants'){
                    prepareStrip.close({immediate:true});
                    const modes=evolutionPreviewCycle('tree'),remembered=cycleMemory.entry('tree');
                    cycleMemory.clearPreview('tree');cycleMemory.remember('tree',modes.includes(remembered)?remembered:DEFAULT_TREE_CYCLE_MODE);
                    if(armedSimulation==='tree'&&!modes.includes(getTreeRules().mode??'classic')){selectTreeMode(DEFAULT_TREE_CYCLE_MODE);window.logArtEvent('SIMULATION_RULES',getSimulationRecordingDetails());}
                    refreshCycleIcons();
                }
                if(id==='patternsCombined'){
                    prepareStrip.close({immediate:true});
                    cycleMemory.clearPreview('crystal');
                    rememberCurrentCycle();
                    refreshCycleIcons();
                }
                if(id==='treeGrowthDebug')updateTreeGrowthDebug();
                if (restoredPatterns || id === 'fibonacci'||id==='tree'||id==='treeVariants'||id==='treeGrowthDebug'||id==='polyrhythmCircles') {
                    persistWorkspaceSettings(getWorkspaceSettings());
                    settingsProfiles?.scheduleCapture();
                }
            }
        });
        if (experimentalSimulations.visible('polyrhythmCircles')) evolutionSlots=placePolyrhythmCircles(evolutionSlots);
        evolutionDrawer = createEvolutionDrawer({
            isVisible:experimentalSimulations.visible,
            showPatterns:()=>experimentalSimulations.visible('patterns'),
            getLabelKey:({id,key})=>isPolyrhythmControl(id) ? polyrhythmControlLabel(id) : id==='crystal'&&experimentalSimulations.visible('patternsCombined')?'drawer_tessellations':key,
            combinePatterns:()=>experimentalSimulations.visible('patternsCombined'),
            getTessellationHomes:()=>evolutionTessellationHomes,
            getDefaultSlots:()=>{
                const layout=settingsProfiles?.defaults().settings.evolutionSlots ?? DEFAULT_EVOLUTION_LAYOUT;
                return experimentalSimulations.visible('polyrhythmCircles') ? placePolyrhythmCircles(layout) : layout;
            },
            controls:dom.controlsContainer,getSlots:()=>evolutionSlots,getActive:activeEvolutionControl,isRunning:()=>isLifePlaying,onResetCycles:resetAllEvolutionCycles,
            canNavigate:()=>isSimModeActive&&!isMacroLoaded&&!isMacroPlaying&&!isExecutingMacroCommand,
            canFollowMacro: () => isSimModeActive && isMacroPlaying && !isMacroFullscreen,
            canEdit:()=>isSimModeActive&&!isLifePlaying&&!isBreathing&&!isMacroLoaded&&!isMacroPlaying&&!isExecutingMacroCommand,
            getText,getLang:getCurrentLang,onLanguageChange,
            onPresentationChange: () => { if (isSimModeActive) updateLayout(); },
            onSave:(slots,homes)=>{if(!isSimModeActive||isLifePlaying||isBreathing||isMacroLoaded||isMacroPlaying)return false;
                evolutionSlots=validateEvolutionSlots(slots);
                if (experimentalSimulations.visible('polyrhythmCircles')) evolutionSlots=placePolyrhythmCircles(evolutionSlots);
                evolutionTessellationHomes=homes;
                evolutionDrawer.applyLayout();persistWorkspaceSettings(getWorkspaceSettings());settingsProfiles?.scheduleCapture();return true;}
        });
        logCurrentStateAsInit();

        const boardCanvas = dom.boardCanvas;
        boardCanvas.addEventListener('pointerdown', onPointerDown);
        boardCanvas.addEventListener('pointermove', onPointerMove);
        boardCanvas.addEventListener('pointerup', onPointerUp);
        boardCanvas.addEventListener('pointercancel', onPointerUp);
        boardCanvas.addEventListener('lostpointercapture', e => {
            onPointerUp(e);
        });
        
        dom.btnRandom.addEventListener('click', (e) => handleCtrlClick(e, randomizeAll));
        dom.macroOverlay.addEventListener('click', (e) => handleCtrlClick(e, stopMacro));

        if (dom.btnMacroPlay) {
            dom.btnMacroPlay.addEventListener('click', (e) => {
                e.stopPropagation(); // קריטי! מונע מהלחיצה לעבור לאוברליי ולכבות את המאקרו בטעות
                handleCtrlClick(e, playMacro);
            });
        }
        
        // --- האזנה לכפתור החלפת פלטה למאקרו ---
        if (dom.btnChangeInitPalette) {
            dom.btnChangeInitPalette.addEventListener('click', (e) => {
                e.stopPropagation(); // מונע כיבוי של המאקרו בגלל לחיצה על האוברליי
                isSelectingMacroPalette = true;
                if (modals && typeof modals.openPaletteModal === 'function') {
                    modals.openPaletteModal();
                }
            });
        }

        dom.btnInvert.addEventListener('click', (e) => handleCtrlClick(e, invertGrid));

const canCyclePaletteColors = () => !isBreathing && !(isLifePlaying && armedSimulation === 'breathe');
bindPickerGestures(dom.btnPalette, {
    onTap: () => switchPalette(),
    onOpen: () => modals.openPaletteModal(),
    onSwipeDown: () => initializeEvolutionBoard({ randomize: true, boardSize: DEFAULT_SIM_INIT.boardSize, useBrushAnchor: true }),
    canSwipeDown: () => !isAnimating && canInitializeEvolutionBoard(),
    onHold: switchPaletteGroup, onSwipeSide: cyclePaletteBrushSize,
    canInteract: canCyclePaletteColors, beforeStart: hideLongPressDisplay,
    holdMs: C.LONG_PRESS_SHOW_MS
});
dom.btnPalette.addEventListener('contextmenu', event => {
    if (!isRightMouseClick(event) || dom.btnPalette.disabled || !canCyclePaletteColors()) return;
    event.preventDefault();
    switchPalette(true);
});

        dom.btnResetBoard.addEventListener('click', (e) => handleCtrlClick(e, () => openStudio({
            language: getCurrentLang(), capture: createStudioRecipeFile,
            onBlocked: () => alert(getText('studio_popup_blocked')),
            onError: () => alert(getText('studio_transfer_failed'))
        })));
        dom.btnSpecialReset.addEventListener('click', (e) => handleCtrlClick(e, visitSomewhereAction));
        bindPickerGestures(dom.btnResizeUp, {
            onTap: () => resizeGrid(resizeIncreasing), onOpen: modals.openResizeModal,
            onSwipeDown: toggleResizeDirection,
            canInteract: () => !isBreathing,
            beforeStart: hideLongPressDisplay
        });
        dom.btnSave.addEventListener('click', (e) => handleCtrlClick(e, openSaveModalWithPreview));
        bindPickerGestures(dom.btnGap, {
            onTap: cycleSeparator, onOpen: modals.openSeparatorCycleModal,
            onSwipeDown: swapSimulationUtilityControl, canSwipeDown: () => isSimModeActive,
            canInteract: () => !isBreathing && !(isLifePlaying && armedSimulation === 'breathe'),
            beforeStart: hideLongPressDisplay
        });
        dom.btnGap.addEventListener('keydown', event => {
            if (event.altKey && event.key === 'ArrowDown') {
                event.preventDefault(); modals.openSeparatorCycleModal();
            }
        });
        dom.btnBrushMode.addEventListener('click', (e) => handleCtrlClick(e, toggleBrushMode));
        dom.btnUndo.addEventListener('click', (e) => handleCtrlClick(e, undo));
        dom.btnRedo.addEventListener('click', (e) => handleCtrlClick(e, redo));
        dom.btnTutorial.addEventListener('click', (e) => handleCtrlClick(e, () => modals.openHelpChoice(dom.btnTutorial)));
        const evolutionHelp = document.getElementById('btnEvolutionHelp');
        evolutionHelp.appendChild(dom.btnResetBoard.querySelector('svg').cloneNode(true));
        bindPickerGestures(evolutionHelp, {
            onTap: () => modals.openHelpChoice(evolutionHelp),
            onOpen: () => modals.openTechnicianMenu(evolutionHelp),
            canInteract: () => evolutionOrientedLayout && isSimModeActive && !isBreathing,
            beforeStart: hideLongPressDisplay
        });
        const technicianStudio = document.getElementById('btnTechnicianStudio');
        technicianStudio.addEventListener('click', () => {
            dom.technicianDialog.close();
            dom.btnResetBoard.click();
        });
        document.getElementById('evolutionOrientedLayoutToggle').addEventListener('change', event => {
            evolutionOrientedLayout = event.target.checked;
            updateEvolutionOrientedLayout();
            settingsProfiles?.scheduleCapture();
        });
        initializeWindMode();
        initializeSimulationSettingsHelp();
        bindPickerGestures(dom.btnSymmetry, {
            onTap: cycleSymmetryMode, onHold: selectKaleidoscope,
            onOpen: () => { symmetryMode = 'off'; updateSymmetryUI(); },
            canInteract: () => !windMode && !isBreathing, beforeStart: hideLongPressDisplay
        });
const canUseSortControl = () => !isBreathing && !(isLifePlaying && armedSimulation === 'breathe');
const sortStripPreference = createSortStripPreference({
    toggle: document.getElementById('sortStripAllMethodsToggle'),
    getEnabled: () => sortStripAllMethods,
    setEnabled: enabled => {
        sortStripAllMethods = enabled;
        settingsProfiles?.scheduleCapture();
    },
    onChange: () => sortModeStrip.close()
});
const sortModeStrip = createEvolutionPrepareStrip({
    stripId: 'sortModeStrip', controls: dom.controlsContainer, board: dom.boardCanvas,
    minimumModes: 1, currentFirst: () => false,
    canPrepare: () => canUseSortControl() && !isMacroLoaded && !isMacroPlaying && !isExecutingMacroCommand,
    modes: () => sortStripPreference.enabled() ? sortCycleWithInactive(sortCycleMethods) : [...sortCycleMethods],
    current: () => currentSortMethod,
    label: (_, method) => getText('startup_sort_' + method),
    icon: (_, __, method) => {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        svg.innerHTML = SORT_MODES.find(mode => mode.method === method).icon;
        return svg;
    },
    prepare: (_, method) => {
        if (dom.colorPickerModal.classList.contains('modal-visible')) transitionPickerSort(() => selectSortMethod(method));
        else selectSortMethod(method);
    }
});
const openSortModeStrip = button => sortModeStrip.open(button, 'sorting', {
    surface: button.closest('.brush-picker-panel') ?? dom.controlsContainer,
    keepBoardClear: !button.closest('.brush-picker-panel')
});
bindPickerGestures(dom.btnCycleSort, {
    onTap: cycleSortMethod, onOpen: modals.openSortCycleModal,
    onHold: () => openSortModeStrip(dom.btnCycleSort),
    onSwipeSide: () => selectSortMethod('luminance'),
    canInteract: canUseSortControl, beforeStart: hideLongPressDisplay,
    holdMs: C.LONG_PRESS_SHOW_MS
});
dom.btnCycleSort.addEventListener('keydown', e => {
    if (e.altKey && e.key === 'ArrowDown') {
        e.preventDefault(); modals.openSortCycleModal();
    }
});
const transitionPickerSort = action => {
    const before = currentSortMethod;
    const previousFrame = capturePaletteColors(dom.board);
    action();
    if (currentSortMethod !== before) {
        modals.renderColorPickerContent();
        showPaletteColorTransition(dom.board, previousFrame);
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            dom.colorPickerSwatches.getAnimations().forEach(animation => animation.cancel());
            dom.colorPickerSwatches.animate([{ opacity: .45 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
        }
    }
};
initializeBrushPickerNavigation({
    sortButton: document.getElementById('btnColorPickerSort'),
    utilityButton: document.getElementById('btnColorPickerSymmetry'),
    sortControl: dom.btnCycleSort, symmetryControl: dom.btnSymmetry,
    separatorControl: dom.btnGap, controlsContainer: dom.controlsContainer,
    usesSeparators: () => isSimModeActive && dom.controlsContainer.classList.contains('sim-separator-control'),
    sortGestures: {
        onTap: () => transitionPickerSort(cycleSortMethod), onOpen: modals.openSortCycleModal,
        onHold: () => openSortModeStrip(document.getElementById('btnColorPickerSort')),
        onSwipeSide: () => transitionPickerSort(() => selectSortMethod('luminance')),
        canInteract: canUseSortControl,
        beforeStart: hideLongPressDisplay, holdMs: C.LONG_PRESS_SHOW_MS
    },
    symmetryGestures: {
        onTap: cycleSymmetryMode, onHold: selectKaleidoscope, onOpen: () => { symmetryMode = 'off'; updateSymmetryUI(); },
        canInteract: () => !windMode && !isBreathing, beforeStart: hideLongPressDisplay
    },
    separatorGestures: {
        onTap: cycleSeparator, onOpen: modals.openSeparatorCycleModal,
        onSwipeDown: swapSimulationUtilityControl, canSwipeDown: () => isSimModeActive,
        canInteract: () => !isBreathing && !(isLifePlaying && armedSimulation === 'breathe'),
        beforeStart: hideLongPressDisplay
    }
});
dom.btnColorPicker.addEventListener('contextmenu', event => {
    if (!isRightMouseClick(event) || dom.btnColorPicker.disabled || windMode || !canCyclePaletteColors()) return;
    event.preventDefault();
    handleColorPickerClick(true);
});
bindPickerGestures(dom.btnColorPicker, {
    onTap: () => {
        if (windMode) { setWindMode(false); return; }
        if (!(isLifePlaying && armedSimulation === 'breathe')) handleColorPickerClick();
    },
    onOpen: () => {
        if (windMode) setWindMode(false);
        modals.openColorPickerModal();
    },
    canSwipeSide: () => !windMode,
    onSwipeSide: direction => {cyclePaletteBrushSize(direction, dom.btnColorPicker);},
    onSwipeDown: () => {
        if (windMode || (!selectedColor && !isRainbowModeActive)) return;
        resetSelectedColor();
        dom.btnColorPicker.animate([{ opacity: .45 }, { opacity: 1 }], { duration: 250 });
    },
    canOpen: () => !(isLifePlaying && armedSimulation === 'breathe'),
    onHold: () => {
        if (windMode || (isLifePlaying && armedSimulation === 'breathe')) return;
        if (startupIntro.teachesAnchor()) {
            selectIntroAnchor();
            return;
        }
        const colors = palette();
        selectedColorIndex = brushHoldColorIndex(colors);
        selectedColor = colors[selectedColorIndex];
        isRainbowModeActive = false;
        updateGlowEffect(); updateColorPickerButtonUI();
    },
    onExtendedHold: () => {
        if (startupIntro.teachesAnchor() || windMode || (isLifePlaying && armedSimulation === 'breathe')) return;
        selectedColor = null;
        selectedColorIndex = -1;
        isRainbowModeActive = true;
        updateGlowEffect(); updateColorPickerButtonUI();
    },
    canInteract: () => !isBreathing, beforeStart: hideLongPressDisplay,
    holdMs: C.LONG_PRESS_SHOW_MS
});
bindPickerGestures(dom.btnWind, {
    onTap: cycleWindEffect,
    onSwipeDown: () => setWindMode(false),
    canSwipeDown: () => windMode && !brushWindExperiment,
    onOpen: () => windSettingsUI.open(),
    canOpen: () => windMode,
    canInteract: () => isSimModeActive && !isMacroLoaded && !isMacroPlaying && !isExecutingMacroCommand,
    beforeStart: hideLongPressDisplay
});
dom.btnWind.addEventListener('keydown', event => {
    if (event.altKey && event.key === 'ArrowUp' && isSimModeActive && windMode && !isMacroLoaded && !isMacroPlaying && !isExecutingMacroCommand) {
        event.preventDefault(); windSettingsUI.open();
    }
});
        bindPickerGestures(dom.btnDark, {
            onTap: goDarkAction, onOpen: visitSomewhereAction,
            onSwipeDown: () => toggleSimMode(),
            canSwipeDown: () => evolutionOrientedLayout && isSimModeActive && !isLifePlaying,
            onHold: initializeEvolutionBoard,
            canInteract: () => !isBreathing,
            beforeStart: hideLongPressDisplay, holdMs: C.LONG_PRESS_SHOW_MS
        });
        bindPickerGestures(dom.btnToggleSimMode, {
            onTap: toggleSimMode,
            onSwipeSide: goDarkAction,
            onSwipeDown: goDarkAction,
            onOpen: () => modals.openTechnicianMenu(dom.btnToggleSimMode),
            upwardSwipeDistance: () => 16,
            onHold: initializeEvolutionBoard,
            canInteract: () => !isBreathing && !isLifePlaying, beforeStart: hideLongPressDisplay,
            holdMs: C.LONG_PRESS_SHOW_MS
        });
        // A swipe opens settings for the selected evolution, including during playback.
        // Tap actions stay independent of that restriction.
        const evolutionExplanation = createEvolutionExplanation(dom.boardCanvas.parentElement.parentElement, { onHelp: modals.openHelpModal });
        modeLayoutUI = createSimulationModeEditor({
            getLayout: () => modeLayout ?? createModeLayout({
                gravitationalSort: gravityCycle, spiral: geometricFlowCycle, ink: vorticesEnabledModes,
                cymatics: RESONANCE_MAPS.filter(map => resonanceCycle.includes(CYMATICS_RESONANCE_MAPS[map]))
            }),
            canUse: () => canUseModeLayout() && !isLifePlaying,
            apply: draft => {
                const layout = validateModeLayout(draft);
                if (!layout || !canUseModeLayout() || isLifePlaying) return false;
                try {
                    localStorage.setItem(MODE_LAYOUT_KEY, JSON.stringify(layout));
                } catch {
                    return false;
                }
                modeLayout = layout;
                for (const family of MODE_FAMILY_IDS) cycleMemory.clearPreview(family);
                if (!isSimModeActive) toggleSimMode({ immediate: true });
                refreshCycleIcons();
                evolutionDrawer.refresh();
                return true;
            },
            getText, getLang: getCurrentLang,
            activeMode: family => layoutOwner(activeLayoutMode()) === family ? activeLayoutMode() : undefined,
            selectMode: activateLayoutMode,
            openTuning: (mode, open) => {
                if (!mode || !canUseModeLayout()) return false;
                const tune = Object.hasOwn(CYMATICS_RESONANCE_MAPS, mode) ? () => cymaticsSettingsUI.open() :
                    LAYOUT_MODES.get(mode)?.origin === 'gravitationalSort' && mode !== 'pinwheel'
                        ? () => modals.openGravitationalSortSettingsModal({ direction: mode }) : null;
                if (open) tune?.();
                return Boolean(tune);
            }
        });
        const evolutionPickers = [
            [dom.btnGameOfLife, 'gameOfLife', cycleGameOfLifeMode, modals.openGolSettingsModal],
            [dom.btnGravitationalSort, 'gravitationalSort',
                () => cycleGravitationalSortMode(startupIntro.teachesSideways() && gsMode === 'up' ? 'right' : undefined), modals.openGravitationalSortSettingsModal],
            [dom.btnContour, 'contour', toggleCracksSimulation, modals.openCracksSettingsModal],
            [dom.btnSpiral, 'spiral', cycleSpiralMode, modals.openSpiralSettingsModal],
            [dom.btnMagnetModes, 'magnet', cycleMagnetMode, modals.openMagnetSettingsModal],
            [dom.btnSandpile, 'sandpile', cycleChiFlowMode, modals.openChiFlowSettingsModal],
            [dom.btnInk,'ink',cycleCircularModes,()=>vorticesCycleUI.open()],
            [dom.btnColorVortices,'colorVortices',cycleColorVorticesPreset,()=>inkSettingsUI.open()],
            [dom.btnPulseSparks,'pulseSparks',cyclePulsePreset,()=>pulseSettingsUI.open()],
            [dom.btnNetwork,'network',toggleNetworkSimulation,()=>networkSettingsUI.open()],
            [dom.btnTree,'tree',toggleTreeSimulation,()=>treeSettingsUI.open()],
            [dom.btnFibonacci, 'fibonacci', () => cycleFibonacciMode(), modals.openFibonacciSettingsModal],
            ...PATTERN_EVOLUTIONS.map(({ id, button }) => [document.getElementById(button), id, () => {
                if(id==='crystal'&&experimentalSimulations.visible('patternsCombined')) cycleFibonacciMode(id,TESSELLATION_MODES);
                else togglePattern(id);
            }, modals.openFibonacciSettingsModal]),
            [dom.btnTuring, 'turing', () => armSimulation('turing'), modals.openTuringSettingsModal],
            [dom.btnNudgeBrighter, 'nudgeBrighter', cycleNudgeMode, modals.openNudgeSettingsModal],
            [dom.btnBrightnessEvo, 'brightnessEvo', cycleBrightnessEvoMode, modals.openBrightnessSettingsModal],
            [dom.btnShowBreatheMenu, 'breathe', cycleBreatheEvoMode, modals.openBreatheSettingsModal],
            ...[['polyrhythm',dom.btnPolyrhythm],['polyrhythmCircles',dom.btnPolyrhythmCircles]].map(([control,button])=>
                [button,control,()=>cyclePolyrhythmPreset(control),()=>{if (!isMacroLoaded && !isMacroPlaying) polyrhythmSettingsUI.open();}]),
            [dom.btnCymatics,'cymatics',cycleCymaticsMode,()=>cymaticsSettingsUI.open()],
            [dom.btnIslands, 'islands', cycleIslandsMode, modals.openIslandsSettingsModal],
            [dom.btnErosion, 'erosion', cycleErosionMode, modals.openErosionSettingsModal],
            [dom.btnDla, 'dla', cycleDlaMode, modals.openDlaSettingsModal]
        ].filter(([button]) => button);
        bindPickerGestures(dom.btnContoursAction, {
            onTap: () => {
                applyContoursOnce();
                showContourBrushAnchor = !armedSimulation;
                updateBrushAnchorIndicator();
            },
            onOpen: modals.openContourSettingsModal,
            onSwipeDown: swapSimulationUtilityControl, canSwipeDown: () => isSimModeActive,
            onExtendedHold: () => evolutionExplanation.show(dom.btnContoursAction, 'contourAction'),
            canInteract: () => !isBreathing && !isMacroLoaded,
            beforeStart: hideLongPressDisplay, holdMs: C.LONG_PRESS_SHOW_MS
        });
        dom.btnContoursAction.addEventListener('keydown', event => {
            if(event.altKey && ['ArrowUp','ArrowDown'].includes(event.key) && !isBreathing && !isMacroLoaded){event.preventDefault();modals.openContourSettingsModal();}
        });
        const evolutionPickerButtons = new Set([...evolutionPickers.map(([button]) => button), dom.btnContoursAction]);
        const canPrepareEvolution = simulation => isSimModeActive && isLifePlaying && !isBreathing &&
            !isMacroLoaded && !isMacroPlaying && !isExecutingMacroCommand &&
            !evolutionExplanation.isOpen() &&
            experimentalSimulations.visible(simulation) && !matchesEvolutionControl(simulation);
        const simulationStripPlayToggle = document.getElementById('simulationStripAutoplayToggle');
        simulationStripPlayToggle.checked = simulationStripAutoplay;
        simulationStripPlayToggle.addEventListener('change', () => {
            simulationStripAutoplay = simulationStripPlayToggle.checked;
            settingsProfiles?.scheduleCapture();
            prepareStrip.close();
        });
        const prepareStrip = createEvolutionPrepareStrip({
            controls: dom.controlsContainer, board: dom.boardCanvas,
            canPrepare: canPrepareEvolution, modes: evolutionPreviewCycle,
            current: simulation => cycleMemory.entry(simulation, evolutionPreviewCycle(simulation)[0]) ?? evolutionPreviewCycle(simulation)[0],
            label: (simulation, mode, index) => evolutionPreviewModeLabel(simulation, mode, index) ||
                getText('evolution_next_mode').replace('{n}', index + 1).replace('{total}', evolutionPreviewCycle(simulation).length),
            icon: (button, simulation, mode) => {
                // Render the existing control icon synchronously, without entering
                // the engine or changing its rules, then restore its prior preview.
                const previous = cycleMemory.previewFor(simulation);
                try {
                    cycleMemory.preview(simulation, mode);
                    refreshCycleIcons();
                    const symbol = captureMacroActivityIcon(button)?.node;
                    if (symbol) for (const node of [symbol, ...symbol.querySelectorAll('[id]')]) node.removeAttribute('id');
                    return symbol;
                } finally {
                    if (previous === undefined) cycleMemory.clearPreview(simulation);
                    else cycleMemory.preview(simulation, previous);
                    refreshCycleIcons();
                }
            },
            prepare: (simulation, mode) => {
                cycleMemory.preview(simulation, mode);
                if (simulationStripAutoplay) {
                    const picker = evolutionPickers.find(([, id]) => id === simulation);
                    handleEvolutionTap(simulation, picker[2]);
                } else refreshCycleIcons();
            }
        });
        evolutionPickers.forEach(([button, simulation, onTap, onOpen]) => {
            const openAssignedFamily = () => modeLayoutUI.openFamily(simulation);
            const canOpenAssignedFamily = () => canUseModeLayout() && !evolutionExplanation.isOpen();
            button.addEventListener('keydown', event => {
                if (!event.altKey || event.key !== 'ArrowUp' || !assignedModes(simulation) || !canOpenAssignedFamily()) return;
                event.preventDefault();
                openAssignedFamily();
            });
            button.addEventListener('contextmenu', event => {
                if (!isRightMouseClick(event) || button.disabled || !isSimModeActive || !isLifePlaying ||
                    isBreathing || isMacroLoaded || isMacroPlaying || isExecutingMacroCommand ||
                    evolutionExplanation.isOpen() ||
                    !experimentalSimulations.visible(simulation) || matchesEvolutionControl(simulation)) return;
                event.preventDefault();
                previewEvolutionMode(simulation);
            });
            bindPickerGestures(button, {
                onTap: () => {
                    if (!startupIntro.activateControl(button)) handleEvolutionTap(simulation, onTap);
                },
                // A tap can open the family picker. Use the native click so it cannot land inside the new dialog.
                nativeTouchTap: () => Boolean(assignedModes(simulation)),
                onOpen: () => assignedModes(simulation) ? openAssignedFamily() : onOpen?.(),
                onSwipeSide: ['gameOfLife','sandpile'].includes(simulation) ? direction => modals.browseEvolutionPreset(simulation,direction) : undefined,
                canSwipeSide: () => contextForModals.canBrowseEvolutionPreset(simulation) && !evolutionExplanation.isOpen(),
                onSwipeSideFallback: evolutionDrawer.swipePage,
                onHorizontalDrag: evolutionDrawer.previewSwipe,
                shouldCommitHorizontalDrag: evolutionDrawer.shouldCommitHorizontalDrag,
                onEnd: evolutionDrawer.endSwipe,
                onHold: () => {
                    if (!button.disabled && prepareStrip.open(button, simulation)) return true;
                    resetEvolutionCycle(simulation);
                    return false;
                },
                onExtendedHold: () => evolutionExplanation.show(button, simulation==='crystal'&&experimentalSimulations.visible('patternsCombined')
                    ? 'tessellations' : isNudgeSimulation(simulation) && isNudgeSimulation() ? armedSimulation : simulation),
                canInteract: () => !isBreathing && experimentalSimulations.visible(simulation),
                canOpen: () => assignedModes(simulation) ? canOpenAssignedFamily() : Boolean(onOpen) && (!['colorVortices', 'network', 'pulseSparks', 'brightnessEvo', 'breathe', 'islands', 'dla', 'spiral', 'gravitationalSort', 'fibonacci'].includes(simulation) || !isMacroLoaded) && !evolutionExplanation.isOpen() && matchesEvolutionControl(simulation) && (simulation!=='ink'||canEditVorticesCycle()),
                beforeStart: hideLongPressDisplay, holdMs: C.LONG_PRESS_SHOW_MS
            });
        });


        dom.btnPlayPauseLife.addEventListener('click', (e) => handleCtrlClick(e, togglePlayPauseLife));
        dom.btnStepForward.addEventListener('click', (e) => handleCtrlClick(e, stepForward));

        dom.btnLangToggle.addEventListener('click', toggleLanguage);
        // dom.btnExitBreathe.addEventListener('click', stopBreatheAnimation); // Removed
        
        document.querySelectorAll('.ctrl').forEach(btn => { 
            if (btn === dom.btnResizeUp || btn === dom.btnResizeDown || btn === dom.btnPalette || btn === dom.btnColorPicker || btn === dom.btnWind || btn === dom.btnCycleSort || btn === dom.btnToggleSimMode || btn === dom.btnDark || btn === dom.btnSymmetry || evolutionPickerButtons.has(btn)) return;
            btn.addEventListener('pointerdown', handlePointerDownCtrl); 
            btn.addEventListener('pointerup', hideLongPressDisplay); 
            btn.addEventListener('pointerleave', hideLongPressDisplay); 
            btn.addEventListener('pointercancel', hideLongPressDisplay);
        });
        window.addEventListener('resize', updateLayout);
        window.addEventListener('contextmenu', e => e.preventDefault());
        
        if (openingResumeMode) {
            if (openingResumeMode === 'evolve') initializeEvolutionBoard({ randomize: true, immediate: true });
            if (intro.showIntro) startupIntro.start({ deferFocus: true });
            await revealOpeningWorkspace(splashScreen);
            splashScreen.remove();
            resumedApp.inert = false;
        } else {
            splashText.style.animation = 'fadeInText 2.5s linear forwards';
            dom.btnPalette.classList.add('splash-palette-reveal');
            await new Promise(r => setTimeout(r, 5000));
            splashText.style.animation = 'fadeOutText 1.5s linear forwards';
            await new Promise(r => setTimeout(r, 1500));
            if (intro.showIntro) {
                dom.btnPalette.classList.remove('splash-palette-reveal');
                startupIntro.start({ deferFocus: true });
            }
            splashScreen.style.opacity = '0';
            await new Promise(r => setTimeout(r, 2000));
            splashScreen.remove();
            dom.btnPalette.classList.remove('splash-palette-reveal');
        }
        if (intro.showIntro) startupIntro.focus();
        else if (!openingResumeMode && !directStartup) armOpeningChoice();
      }

      initializeApp();

})();
