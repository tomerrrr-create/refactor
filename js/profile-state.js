import { INITIAL_CRACKS_GROWTH } from './cracks-settings.js';
import { DEFAULT_CONTOUR_ACTION_RULES } from './contour-action-settings.js';
import { DEFAULT_NUDGE_INTERVAL } from './nudge-settings.js';
import { INITIAL_PULSE_RULES } from './simulations/pulse-sparks.js';
import { createPulseControlPresets } from './pulse-control-presets.js';
import { DEFAULT_EVOLUTION_LAYOUT, parkTessellationModes, placePolyrhythmCircles, validateEvolutionSlots } from './evolution-drawer-settings.js';
import { INITIAL_EVOLUTION_TUNING, validateEvolutionTuning } from './evolution-tuning.js';
import { DEFAULT_SEPARATOR_CYCLE } from './separator-cycle.js';
import { resolveSavedBloom } from './soft-bloom.js';
import { upgradeResonanceCycleDefault } from './resonance-cycle.js';
import { loadStartupProfile, saveStartupProfile } from './startup-profile.js';
import { SORT_STRIP_ALL_KEY } from './evolution-prepare-strip.js';
import { DEFAULT_SORT_CYCLE, LEGACY_DEFAULT_SORT_CYCLE, PREVIOUS_DEFAULT_SORT_CYCLE } from './sort-cycle-settings.js';
import { RANDOM_STARTUP_PALETTE } from './startup-settings.js';
import { validateWorkspaceSettings, readWorkspaceSettingsFile, serializeWorkspaceSettings, defaultWorkspaceSettings, defaultSimulationPreferences, migrateEvolutionSelections } from './workspace-settings.js';
import { GAME_OF_LIFE_PRESETS, CHI_FLOW_PRESETS, defaultGameOfLifeRules } from './constants.js';
import { normalizeCycleSources, inferCycleSources } from './evolution-cycle-settings.js';
import { DEFAULT_VORTICES_CYCLE } from './vortices-modes.js';

import { DEFAULT_SMOOTH_RENDERING } from './smooth-rendering-settings.js';
import { DEFAULT_SOFT_BLOOM, DEFAULT_BLOOM_INTENSITY } from './soft-bloom.js';

export const PROFILE_STORAGE_KEY = 'colorGridProfileDraftsV1';
const clone = value => JSON.parse(JSON.stringify(value));
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
// Key order does not change whether settings match. Rule arrays already use the app's normalized order.
const canonical = value => JSON.stringify(value, function (key, item) {
    return object(item) ? Object.fromEntries(Object.keys(item).sort().map(name => [name, item[name]])) : item;
});
const equal = (a, b) => canonical(a) === canonical(b);

export function validateProfileSnapshot(value) {
    const original = validateWorkspaceSettings(value.settings);
    const selections = original.evolutionSelections;
    const settings = migrateEvolutionSelections(original, Object.fromEntries(
        ['gameOfLife','chiFlow'].map(name => [name, value.identity?.[name]?.index ?? 0])));
    settings.simulationTheme ??= 'blue';
    settings.simulationPlaybackTheme ??= 'gold';
    const snapshot = { settings };
    if (value.identity || selections) {
        snapshot.identity = {};
        for (const [name, presets] of [['gameOfLife', GAME_OF_LIFE_PRESETS], ['chiFlow', CHI_FLOW_PRESETS]]) {
            const identity = value.identity ? value.identity[name] : {
                index: 0, yoursRules: original.cycles[name][0], sources: inferCycleSources(settings.cycles[name], presets)
            };
            if (!identity || !Number.isInteger(identity.index) || identity.index < 0 || identity.index > 2) throw Error('Invalid profile identity');
            const cycles = clone(settings.cycles);
            cycles[name][0] = identity.yoursRules;
            const checked = validateWorkspaceSettings({ ...settings, cycles });
            const sources = [...(identity.sources || [])];
            if (selections?.[name]) sources[identity.index] = Object.entries(presets)
                .find(([, rules]) => equal(rules, selections[name]))?.[0] || 'custom-' + identity.index;
            snapshot.identity[name] = {
                index: identity.index,
                sources: normalizeCycleSources(sources, settings.cycles[name], presets),
                yoursRules: checked.cycles[name][0]
            };
        }
    }
    return snapshot;
}

// Slider stations I–V use zero-based indices internally.
const PROFILE_EROSION_STAGES = [
    { 'channels-solid': 0, channels: 4 },
    { 'channels-solid': 2, channels: 4 },
    { 'channels-solid': 3, channels: 4 }
];

const FORMER_PROFILE_ONE_CHI_FLOW = ['Harmony', 'Ripples', 'Alexis'];
const PROFILE_THREE_CHI_FLOW = ['Electric', 'Harmony', 'Alexis'];
const FORMER_TOPOGRAPHY_CYCLE = ['Topography', 'Harmony', 'Ripples'];
const PROFILE_CHI_FLOW = [['Nova', 'Harmony', 'Ripples'], FORMER_PROFILE_ONE_CHI_FLOW, PROFILE_THREE_CHI_FLOW];
const PROFILE_DEFAULTS_VERSION = 27;
const PROFILE_CIRCLE_CYCLE = Object.freeze(['turbine2', 'black_hole']);
const FORMER_PROFILE_ONE_DRAWER_LAYOUT = Object.freeze(validateEvolutionSlots([
    'sandpile', 'gameOfLife', null, 'brightnessEvo', 'islands',
    'nudgeBrighter', 'gravitationalSort', null, 'erosion', 'magnet',
    'network', 'dla', null, 'spiral', 'ink',
    'tree', null, null, null, 'contour',
    'crystal', 'fibonacci', 'pulseSparks', 'apollonian', 'voronoi',
    'cymatics', 'polyrhythm', null, null, 'turing',
    // Stockpile, in display order.
    'breathe', 'octagonal', 'pinwheel-map'
]));
const FOCUS_264_DRAWER_LAYOUT = Object.freeze(validateEvolutionSlots([
    'sandpile', 'dla', 'gameOfLife', 'brightnessEvo', 'islands',
    'nudgeBrighter', 'gravitationalSort', null, 'erosion', 'magnet',
    null, 'tree', 'network', 'contour', null,
    'spiral', 'pulseSparks', null, 'polyrhythm', 'ink',
    null, null, 'apollonian', null, null,
    'cymatics', 'crystal', null, 'voronoi', 'turing',
    // Stockpile, in display order.
    'breathe', 'octagonal', 'pinwheel-map', 'fibonacci'
]));
const OPALINE_TRANCE_DRAWER_LAYOUT = Object.freeze(validateEvolutionSlots([
    'sandpile', 'contour', 'gameOfLife', 'brightnessEvo', 'islands',
    'nudgeBrighter', 'gravitationalSort', null, 'erosion', 'magnet',
    null, 'tree', 'network', 'cymatics', null,
    'spiral', 'polyrhythmCircles', null, 'polyrhythm', 'ink',
    null, null, 'apollonian', null, null,
    'dla', 'crystal', null, 'voronoi', 'turing',
    // Stockpile, in display order.
    'breathe', 'octagonal', 'pinwheel-map', 'fibonacci', 'pulseSparks'
]));
const GOLDEN_MIDNIGHT_DRAWER_LAYOUT = Object.freeze(validateEvolutionSlots([
    'sandpile', 'contour', 'gameOfLife', 'brightnessEvo', 'islands',
    'nudgeBrighter', 'gravitationalSort', null, 'erosion', 'magnet',
    null, 'tree', 'network', 'dla', null,
    'cymatics', 'polyrhythmCircles', null, 'polyrhythm', 'ink',
    null, 'spiral', null, 'apollonian', null,
    null, 'crystal', null, 'voronoi', null,
    // Stockpile, in display order.
    'breathe', 'octagonal', 'pinwheel-map', 'pulseSparks', 'turing', 'fibonacci'
]));
const JASMINE_DRAWER_LAYOUT = Object.freeze(validateEvolutionSlots([
    'spiral', 'sandpile', 'gameOfLife', 'brightnessEvo', 'islands',
    'contour', 'gravitationalSort', null, 'erosion', 'magnet',
    'cymatics', 'ink', null, 'network', 'dla',
    'nudgeBrighter', null, null, null, 'tree',
    null, 'crystal', 'apollonian', 'voronoi', null,
    null, 'polyrhythmCircles', null, 'polyrhythm', null,
    // Stockpile, in display order.
    'breathe', 'octagonal', 'pinwheel-map', 'pulseSparks', 'turing', 'fibonacci'
]));
const GEMS_DRAWER_LAYOUT = Object.freeze(validateEvolutionSlots([
    'spiral', 'sandpile', 'gameOfLife', 'brightnessEvo', 'islands',
    'nudgeBrighter', 'gravitationalSort', null, 'erosion', 'magnet',
    'contour', null, null, null, 'colorVortices',
    'network', 'tree', null, 'dla', 'cymatics',
    null, null, 'crystal', null, null,
    'apollonian', 'polyrhythmCircles', null, 'polyrhythm', 'voronoi',
    // Stockpile, in display order.
    'breathe', 'octagonal', 'pinwheel-map', 'pulseSparks', 'turing', 'fibonacci', 'ink'
]));
const PROFILE_ONE_DRAWER_LAYOUT = Object.freeze(validateEvolutionSlots([
    'spiral', 'sandpile', 'gameOfLife', 'brightnessEvo', 'islands',
    'nudgeBrighter', 'gravitationalSort', null, 'erosion', 'magnet',
    'dla', 'network', 'pulseSparks', 'tree', 'colorVortices',
    'contour', null, null, null, 'cymatics',
    null, null, 'crystal', null, null,
    'apollonian', 'polyrhythmCircles', null, 'polyrhythm', 'voronoi',
    // Stockpile, in display order.
    'breathe', 'octagonal', 'pinwheel-map', 'turing', 'ink', 'fibonacci'
]));
// Independent of incremental defaults upgrades: this release deliberately resets only profile 1.
export const PROFILE_ONE_STARTUP_VERSION = 1;
export const PROFILE_ONE_EVOLUTION_LAYOUT_VERSION = 6;

function chiFlowPresetSlots(sources, reachPercent) {
    return sources.map(name => ({
        ...clone(CHI_FLOW_PRESETS[name]),
        ...(reachPercent === undefined ? {} : { reachPercent })
    }));
}

function applyProfileChiFlow(snapshot, index) {
    const sources = PROFILE_CHI_FLOW[index];
    snapshot.settings.cycles.chiFlow = chiFlowPresetSlots(sources, index === 2 ? 400 : undefined);
    if (snapshot.identity) snapshot.identity.chiFlow = {
        index: 0, sources: [...sources],
        yoursRules: clone(snapshot.settings.cycles.chiFlow[0])
    };
}

function applyProfileOneDefaults(snapshot) {
    Object.assign(snapshot.settings.startup, {
        paletteName: RANDOM_STARTUP_PALETTE, fill: 'random', brushColor: 'none', brushSize: 1, separatorPx: 2, boardSize: 21, symmetry: 'off', interfaceMode: 'creative'
    });
    snapshot.settings.brush.symmetry = 'off';
}

// Profile 1 supplies every unspecified setting; named rules remain snapshots.
export function defaultProfileSnapshots(initial, { legacySecond = false, legacyOrder = false } = {}) {
    const first = validateProfileSnapshot(initial);
    if (!legacySecond) upgradeSortCycleDefaults(first.settings);
    // Keep profile-specific factory layouts out of the shared baseline.
    if ([FORMER_PROFILE_ONE_DRAWER_LAYOUT, FOCUS_264_DRAWER_LAYOUT, OPALINE_TRANCE_DRAWER_LAYOUT, GOLDEN_MIDNIGHT_DRAWER_LAYOUT, JASMINE_DRAWER_LAYOUT, GEMS_DRAWER_LAYOUT, PROFILE_ONE_DRAWER_LAYOUT].some(layout => equal(first.settings.evolutionSlots, layout))) {
        delete first.settings.evolutionSlots;
        delete first.settings.evolutionTessellationHomes;
        if (equal(first.settings.simulationPreferences?.circularCycle, PROFILE_CIRCLE_CYCLE)) {
            first.settings.simulationPreferences.circularCycle = [...DEFAULT_VORTICES_CYCLE];
        }
    }
    first.settings.simulationTheme = 'gold';
    const profiles = [first, clone(first), clone(first)];
    for (const [index, paletteName, fill, theme] of [
        [1, 'Golden Midnight Extended', 'random', 'gold'],
        [2, 'Ancient 264', 'dark', 'teal']
    ]) {
        const snapshot = profiles[index];
        Object.assign(snapshot.settings.startup, { paletteName, fill, interfaceMode: 'simulation' });
        snapshot.settings.simulationTheme = theme;
    }
    Object.assign(profiles[2].settings.startup, { boardSize: 15, fill: 'random', separatorPx: 0 });
    profiles[0].settings.startup.separatorPx = 5; // Relative Large.
    Object.assign(profiles[1].settings.startup, { boardSize: 11, separatorPx: 2 }); // Legacy value 2 maps to relative Small.
    profiles[1].settings.sortCycle = first.settings.sortCycle
        .filter(method => !['outside-in', 'temperature'].includes(method));
    for (const method of ['rainbow-fold', 'zig-zag']) {
        if (!profiles[1].settings.sortCycle.includes(method)) profiles[1].settings.sortCycle.push(method);
    }
    for (const [index, size] of [1, 11, 3].entries()) {
        profiles[index].settings.simulationInit.brushSize = size;
        profiles[index].settings.startup.brushSize = 1;
        profiles[index].settings.brush.size = 1;
    }
    Object.assign(profiles[1].settings.simulationInit, { symmetry: 'off', brushColor: 'first' });
    profiles[1].settings.startup.symmetry = 'off';
    profiles[1].settings.brush.symmetry = 'off';
    profiles[1].settings.startup.brushColor = 'first';
    // The left/right gold columns mirror left/right (named 'horizontal' internally).
    Object.assign(profiles[2].settings.simulationInit, { brushSize: 1, brushColor: 'rainbow', symmetry: 'horizontal' });
    profiles[2].settings.cycles.gameOfLife[0] = clone(GAME_OF_LIFE_PRESETS.btnGolPresetPaint2);
    if (profiles[2].identity) {
        profiles[2].identity.gameOfLife.index = 0;
        profiles[2].identity.gameOfLife.sources[0] = 'btnGolPresetPaint2';
        profiles[2].identity.gameOfLife.yoursRules = clone(GAME_OF_LIFE_PRESETS.btnGolPresetPaint2);
    }
    profiles[2].settings.startup.brushColor = 'lightest';
    profiles.forEach((snapshot, index) => {
        applyProfileChiFlow(snapshot, index);
        snapshot.settings.rules.erosion.erosionStages = { ...PROFILE_EROSION_STAGES[index] };
        delete snapshot.settings.rules.erosion.erosionEvents;
        delete snapshot.settings.rules.erosion.erosionPace;
    });
    applyProfileOneDefaults(profiles[0]);
    if (!legacySecond) {
        profiles[0].settings.startup.skipOpeningChoice = false;
        profiles[2].settings.startup.skipOpeningChoice = false;
        profiles[1] = clone(profiles[0]);
        Object.assign(profiles[1].settings.startup, { boardSize:249, separatorPx:0, fill:'random', interfaceMode:'simulation', brushColor:'first', skipOpeningChoice:true });
    }
    for (const profile of profiles) {
        profile.settings.sortStripAllMethods ??= false;
        profile.settings.simulationStripAutoplay ??= false;
        profile.settings.evolutionOrientedLayout = false;
    }
    if (!legacySecond && !legacyOrder) [profiles[0], profiles[1]] = [profiles[1], profiles[0]];
    if (!legacySecond && !legacyOrder) {
        profiles[0].settings.evolutionOrientedLayout = true;
        profiles[0].settings.evolutionSlots = [...PROFILE_ONE_DRAWER_LAYOUT];
        delete profiles[0].settings.evolutionTessellationHomes;
        profiles[2].settings.evolutionSlots = [...FORMER_PROFILE_ONE_DRAWER_LAYOUT];
        delete profiles[2].settings.evolutionTessellationHomes;
        for (const index of [0, 2]) {
            profiles[index].settings.simulationPreferences = {
                ...profiles[index].settings.simulationPreferences,
                circularCycle: [...PROFILE_CIRCLE_CYCLE]
            };
        }
        for (const profile of profiles) profile.settings.startup.skipOpeningChoice = true;
    }
    return profiles.map(validateProfileSnapshot);
}

function upgradeSortCycleDefaults(settings) {
    if (equal(settings.sortCycle, LEGACY_DEFAULT_SORT_CYCLE) || equal(settings.sortCycle, PREVIOUS_DEFAULT_SORT_CYCLE)) {
        settings.sortCycle = [...DEFAULT_SORT_CYCLE];
    }
}

// Reset uses application defaults, never another profile's saved personal settings.
export function factoryProfileSnapshot(index, options = {}) {
    if (!Number.isInteger(index) || index < 0 || index > 2) throw Error('Invalid profile');
    const settings = defaultWorkspaceSettings();
    settings.cycles.gameOfLife[0] = clone(defaultGameOfLifeRules);
    settings.gameOfLifeDeadColor = 'luminance';
    settings.rules.magnet.anchorColor = 'luminance';
    settings.contourAction = { ...DEFAULT_CONTOUR_ACTION_RULES };
    settings.nudgeIntervalMs = DEFAULT_NUDGE_INTERVAL;
    settings.nudgeAuto = true;
    settings.evolutionTuning = validateEvolutionTuning(INITIAL_EVOLUTION_TUNING);
    settings.rules.contour.growth = clone(INITIAL_CRACKS_GROWTH);
    Object.assign(settings.smoothing, { display: DEFAULT_SMOOTH_RENDERING,
        bloom: DEFAULT_SOFT_BLOOM, bloomIntensity: DEFAULT_BLOOM_INTENSITY });
    settings.simulationPreferences = defaultSimulationPreferences();
    const identity = {};
    for (const [name, presets] of [['gameOfLife', GAME_OF_LIFE_PRESETS], ['chiFlow', CHI_FLOW_PRESETS]]) {
        identity[name] = { index: 0, sources: inferCycleSources(settings.cycles[name], presets),
            yoursRules: clone(settings.cycles[name][0]) };
    }
    return defaultProfileSnapshots({ settings, identity }, options)[index];
}

// Upgrade matching factory values and introduce new fields without replacing personal choices.
function upgradeFactoryValues(current, previous, next) {
    if (equal(current, previous)) return clone(next);
    if (!object(current) || !object(previous) || !object(next)) return clone(current);
    const result = clone(current);
    for (const key of new Set([...Object.keys(previous), ...Object.keys(next)])) {
        if (!Object.hasOwn(next, key)) {
            if (equal(current[key], previous[key])) delete result[key];
        } else if (!Object.hasOwn(current, key) && !Object.hasOwn(previous, key)) {
            result[key] = clone(next[key]);
        } else if (Object.hasOwn(current, key) && Object.hasOwn(previous, key)) {
            result[key] = upgradeFactoryValues(current[key], previous[key], next[key]);
        }
    }
    return result;
}

// Merge only manual changes since the last observation. Replay can change runtime
// settings without becoming a preference; endReplay resets that observation.
function mergeChanges(draft, previous, current) {
    if (equal(previous, current)) return clone(draft);
    if (object(draft) && object(previous) && object(current)) {
        return Object.fromEntries(Object.keys(current).map(key => [key,
            Object.hasOwn(previous, key) && Object.hasOwn(draft, key)
                ? mergeChanges(draft[key], previous[key], current[key]) : clone(current[key])]));
    }
    if (Array.isArray(draft) && Array.isArray(previous) && Array.isArray(current) &&
        draft.length === previous.length && previous.length === current.length) {
        return current.map((item, index) => mergeChanges(draft[index], previous[index], item));
    }
    return clone(current);
}

// Compare effective preferences, not optional field spelling or preset label IDs.
function defaultComparable(value, factory) {
    const snapshot = validateProfileSnapshot(value);
    const settings = snapshot.settings;
    if (JSON.stringify(settings.evolutionSlots) === JSON.stringify(DEFAULT_EVOLUTION_LAYOUT)) delete settings.evolutionSlots;
    if (equal(settings.rules.pulseSparks, INITIAL_PULSE_RULES)) delete settings.rules.pulseSparks;
    if (equal(settings.pulseControlPresets, createPulseControlPresets())) delete settings.pulseControlPresets;
    // The old default color field and the live brush-only Cracks color are equivalent.
    if (settings.rules.contour.lineColor === 'darkest') settings.rules.contour.lineColor = 'brush';
    settings.evolutionTuning = validateEvolutionTuning(settings.evolutionTuning);
    settings.gameOfLifeGenetics ??= 'rgb';
    settings.gameOfLifeDeadColor ??= 'current';
    settings.separatorCycle ??= [...DEFAULT_SEPARATOR_CYCLE];
    const bloom = resolveSavedBloom(settings.smoothing);
    Object.assign(settings.smoothing, { bloom: bloom.enabled, bloomIntensity: bloom.intensity });
    settings.simulationPreferences = { ...defaultSimulationPreferences(), ...settings.simulationPreferences };
    settings.sortStripAllMethods ??= false;
    settings.simulationStripAutoplay ??= false;
    settings.evolutionOrientedLayout ??= false;
    const identity = Object.fromEntries(['gameOfLife', 'chiFlow'].map(name => [name, {
        index: snapshot.identity?.[name].index ?? 0,
        yoursRules: snapshot.identity?.[name].yoursRules ?? factory.identity[name].yoursRules
    }]));
    return { settings, identity };
}

const AUTOSAVED_PULSE_PREFERENCES = ['emissionJitter', 'collisionSpread', 'colorRecovery', 'advanceOnEmission', 'limitEmissions', 'emissionLimit', 'singlePointCollisions', 'fibonacciImpact', 'collisionNeighborMode'];

// Simulation edits and brush shape belong to this session until explicitly
// saved. Older Pulse Sparks profiles can still have standalone switch preferences.
function withSavedSessionPreferences(draft, saved, { autosavePulseSwitches = true } = {}) {
    const result = clone(draft);
    for (const key of ['rules', 'cycles', 'polyrhythmBlockGroups', 'polyrhythmUnifiedBlockSize', 'polyrhythmCircleBlockSize', 'nudgeIntervalMs', 'nudgeAuto', 'evolutionTuning', 'gameOfLifeGenetics', 'gameOfLifeDeadColor', 'contourAction']) {
        if (Object.hasOwn(saved.settings, key)) result.settings[key] = clone(saved.settings[key]);
        else delete result.settings[key];
    }
    if (autosavePulseSwitches && !result.settings.cycles.pulseSparks) {
        const draftRules = draft.settings.rules.pulseSparks ?? INITIAL_PULSE_RULES;
        const savedRules = result.settings.rules.pulseSparks ?? INITIAL_PULSE_RULES;
        if (AUTOSAVED_PULSE_PREFERENCES.some(key => draftRules[key] !== savedRules[key])) {
            result.settings.rules.pulseSparks = { ...savedRules };
            for (const key of AUTOSAVED_PULSE_PREFERENCES) result.settings.rules.pulseSparks[key] = draftRules[key];
        }
    }
    if (result.settings.simulationPreferences && saved.settings.simulationPreferences?.magnetAnchorLimit !== undefined) {
        result.settings.simulationPreferences.magnetAnchorLimit = saved.settings.simulationPreferences.magnetAnchorLimit;
    }
    if (Object.hasOwn(saved.settings.brush, 'shape')) result.settings.brush.shape = saved.settings.brush.shape;
    else delete result.settings.brush.shape;
    if (saved.identity) result.identity = clone(saved.identity);
    else delete result.identity;
    return result;
}

export function createProfileState(initial, storage) {
    initial = validateProfileSnapshot(initial);
    const factories = [0, 1, 2].map(index => factoryProfileSnapshot(index));
    const defaults = factories.map(value => defaultComparable(value, value));
    let state = { version: 1, defaultsVersion: PROFILE_DEFAULTS_VERSION, profileOneStartupVersion: 0, profileOneEvolutionLayoutVersion: 0, selected: 0,
        profiles: defaultProfileSnapshots(initial).map((snapshot, index) => {
            const baseline = withSavedSessionPreferences(snapshot, factories[index], { autosavePulseSwitches: false });
            return { saved: clone(baseline), draft: clone(baseline) };
        }) };
    let protectedProfiles;
    let restored = false, previousDefaultsVersion = 0, storageError = false, suspended = false, observed = clone(initial);
    try {
        storage ??= globalThis.localStorage;
        const text = storage.getItem(PROFILE_STORAGE_KEY);
        if (text !== null) {
            if (text.length > 8 * 1024 * 1024) throw Error('Profiles are too large');
            const value = JSON.parse(text);
            previousDefaultsVersion = value.defaultsVersion || 0;
            if (value?.version !== 1 || !Number.isInteger(value.selected) || value.selected < 0 || value.selected > 2 ||
                !Array.isArray(value.profiles) || value.profiles.length !== 3) throw Error('Invalid profiles');
            state = { version: 1, defaultsVersion: PROFILE_DEFAULTS_VERSION, profileOneStartupVersion: Number.isInteger(value.profileOneStartupVersion) ? value.profileOneStartupVersion : 0, profileOneEvolutionLayoutVersion: Number.isInteger(value.profileOneEvolutionLayoutVersion) ? value.profileOneEvolutionLayoutVersion : 0, selected: value.selected, profiles: value.profiles.map(profile => ({
                saved: validateProfileSnapshot(profile.saved), draft: validateProfileSnapshot(profile.draft)
            })) };
            // Older releases restored Polyrhythm edits from the draft on every opening.
            // Keep that previous baseline once, before new edits become session-only.
            if (previousDefaultsVersion < 25) {
                for (const {saved, draft} of state.profiles) {
                    const cycle = draft.settings.cycles.polyrhythm;
                    if (cycle) saved.settings.cycles.polyrhythm = clone(cycle);
                }
            }
            if (state.profileOneStartupVersion < PROFILE_ONE_STARTUP_VERSION) protectedProfiles = clone(state.profiles.slice(1));
            if (!value.defaultsVersion) {
                const baseline = state.profiles[0].saved;
                const defaults = defaultProfileSnapshots(baseline);
                for (let index = 0; index < 3; index++) {
                    const profile = state.profiles[index];
                    // Only replace the old identical, untouched copies. Keep personal settings.
                    if (index > 0 && equal(profile.saved, baseline) && equal(profile.draft, baseline)) {
                        state.profiles[index] = { saved: clone(defaults[index]), draft: clone(defaults[index]) };
                    } else {
                        for (const kind of ['saved', 'draft']) {
                            if (!Object.hasOwn(value.profiles[index][kind].settings, 'simulationTheme')) {
                                profile[kind].settings.simulationTheme = ['blue', 'gold', 'teal'][index];
                            }
                        }
                    }
                }
            }
            if ((value.defaultsVersion || 0) < 2) {
                // Upgrade only previous default values; retain explicit personal overrides.
                for (const [index, profile] of state.profiles.entries()) {
                    for (const kind of ['saved', 'draft']) {
                        const settings = profile[kind].settings;
                        const size = [1, 11, 3][index];
                        if (settings.simulationInit.brushSize === 7) settings.simulationInit.brushSize = size;
                        if (settings.brush.size === 1) settings.brush.size = size;
                        if (settings.startup.brushSize === 1) settings.startup.brushSize = size;
                        if (index === 1) {
                            settings.simulationInit.symmetry ??= 'off';
                            settings.simulationInit.brushColor ??= 'first';
                        }
                        if (index === 2) settings.simulationInit.brushColor ??= 'lightest';
                        if (index > 0 && settings.startup.brushColor === 'none') {
                            settings.startup.brushColor = index === 1 ? 'first' : 'lightest';
                        }
                    }
                }
            }
            if ((value.defaultsVersion || 0) < 3) {
                for (const [index, profile] of state.profiles.entries()) {
                    for (const kind of ['saved', 'draft']) {
                        const rules = profile[kind].settings.rules.erosion;
                        // Shared/absolute legacy rates and explicit per-mode edits stay exact.
                        if (!Object.hasOwn(rules, 'erosionEvents') && !Object.hasOwn(rules, 'erosionPace')) {
                            rules.erosionStages = { ...PROFILE_EROSION_STAGES[index], ...rules.erosionStages };
                        }
                    }
                }
            }
            if ((value.defaultsVersion || 0) < 4) {
                for (const [index, profile] of state.profiles.entries()) {
                    for (const kind of ['saved', 'draft']) {
                        const startup = profile[kind].settings.startup;
                        if (index === 0 && startup.separatorPx === 2) startup.separatorPx = 5;
                        if (index === 1) {
                            if (startup.boardSize === 7) startup.boardSize = 11;
                        }
                    }
                }
            }
            if ((value.defaultsVersion || 0) < 5) {
                for (const kind of ['saved', 'draft']) {
                    const snapshot = state.profiles[2][kind];
                    const { startup, simulationInit, cycles } = snapshot.settings;
                    if (startup.boardSize === 7) startup.boardSize = 15;
                    if (startup.fill === 'dark') startup.fill = 'random';
                    if (startup.separatorPx === 2) startup.separatorPx = 0;
                    if (simulationInit.brushSize === 3) simulationInit.brushSize = 1;
                    if (!simulationInit.brushColor || simulationInit.brushColor === 'lightest') simulationInit.brushColor = 'rainbow';
                    if (!simulationInit.symmetry || simulationInit.symmetry === 'kaleidoscope') simulationInit.symmetry = 'horizontal';
                    if (equal(cycles.gameOfLife[0], GAME_OF_LIFE_PRESETS.btnGolPresetPaint)) {
                        cycles.gameOfLife[0] = clone(GAME_OF_LIFE_PRESETS.btnGolPresetPaint2);
                        if (snapshot.identity) {
                            snapshot.identity.gameOfLife.sources[0] = 'btnGolPresetPaint2';
                            if (equal(snapshot.identity.gameOfLife.yoursRules, GAME_OF_LIFE_PRESETS.btnGolPresetPaint)) {
                                snapshot.identity.gameOfLife.yoursRules = clone(GAME_OF_LIFE_PRESETS.btnGolPresetPaint2);
                            }
                        }
                    }
                }
            }
            if ((value.defaultsVersion || 0) < 6) {
                for (const [index, profile] of state.profiles.entries()) {
                    const formerSize = [1, 11, 3][index];
                    for (const kind of ['saved', 'draft']) {
                        const settings = profile[kind].settings;
                        if (settings.startup.brushSize === formerSize) settings.startup.brushSize = 1;
                        if (settings.brush.size === formerSize) settings.brush.size = 1;
                    }
                }
            }
            if ((value.defaultsVersion || 0) < 7) {
                const previous = defaultWorkspaceSettings();
                previous.startup.paletteName = 'Journey';
                for (const kind of ['saved', 'draft']) {
                    const snapshot = state.profiles[0][kind];
                    const updated = clone(snapshot);
                    applyProfileOneDefaults(updated);
                    for (const key of ['paletteName', 'fill', 'brushColor', 'brushSize']) {
                        if (snapshot.settings.startup[key] === previous.startup[key]) {
                            snapshot.settings.startup[key] = updated.settings.startup[key];
                        }
                    }
                    if (equal(snapshot.settings.cycles.chiFlow, previous.cycles.chiFlow)) {
                        applyProfileChiFlow(snapshot, 0);
                    }
                }
            }
            if ((value.defaultsVersion || 0) < 8) {
                for (const kind of ['saved', 'draft']) {
                    const startup = state.profiles[0][kind].settings.startup;
                    if (startup.separatorPx === 5) startup.separatorPx = 0;
                }
            }
            if ((value.defaultsVersion || 0) < 9) {
                for (const kind of ['saved', 'draft']) {
                    const startup = state.profiles[0][kind].settings.startup;
                    if (startup.boardSize === 7) startup.boardSize = 249;
                }
            }
            if ((value.defaultsVersion || 0) < 10) {
                const previousStages = [0, 3, 4];
                for (const [index, profile] of state.profiles.entries()) {
                    for (const kind of ['saved', 'draft']) {
                        const rules = profile[kind].settings.rules.erosion;
                        if (!Object.hasOwn(rules, 'erosionEvents') && !Object.hasOwn(rules, 'erosionPace') &&
                            rules.erosionStages?.channels === previousStages[index]) {
                            rules.erosionStages.channels = 4;
                        }
                    }
                }
            }
            if ((value.defaultsVersion || 0) < 11) {
                // Upgrade former factory values only; keep personal overrides and other profiles.
                const previous = { paletteName: 'Autumn into Winter 264', boardSize: 249,
                    separatorPx: 0, fill: 'dark', brushColor: 'rainbow' };
                const next = { paletteName: RANDOM_STARTUP_PALETTE, boardSize: 21,
                    separatorPx: 3, fill: 'random', brushColor: 'none' };
                for (const kind of ['saved', 'draft']) {
                    const startup = state.profiles[0][kind].settings.startup;
                    for (const key of Object.keys(previous)) {
                        if (startup[key] === previous[key]) startup[key] = next[key];
                    }
                }
            }
            if ((value.defaultsVersion || 0) < 12) {
                // Small uses the existing stored value 2, mapped to relative level 1.
                for (const kind of ['saved', 'draft']) {
                    const startup = state.profiles[0][kind].settings.startup;
                    if (startup.separatorPx === 3) startup.separatorPx = 2;
                }
            }
            if ((value.defaultsVersion || 0) < 13) {
                for (const [index, profile] of state.profiles.entries()) for (const kind of ['saved','draft']) {
                    const settings = profile[kind].settings;
                    if (value.profiles[index][kind].settings.evolutionTuning?.brightnessEvo?.smoothing === undefined) {
                        const tuning = validateEvolutionTuning(settings.evolutionTuning);
                        tuning.brightnessEvo.smoothing = INITIAL_EVOLUTION_TUNING.brightnessEvo.smoothing;
                        settings.evolutionTuning = tuning;
                    }
                }
            }
            if ((value.defaultsVersion || 0) < 14) {
                // Fill only absent profile defaults once. Explicit growth values,
                // including the canonical legacy preset, retain their meaning.
                for (const [index, profile] of state.profiles.entries()) for (const kind of ['saved','draft']) {
                    if (value.profiles[index][kind].settings.rules?.contour?.growth === undefined) {
                        profile[kind].settings.rules.contour.growth = clone(INITIAL_CRACKS_GROWTH);
                    }
                }
            }
            if ((value.defaultsVersion || 0) < 15) {
                const paint4 = GAME_OF_LIFE_PRESETS.btnGolPresetPaint;
                for (const profile of state.profiles.slice(0, 2)) {
                    for (const snapshot of [profile.saved, profile.draft]) {
                        const identity = snapshot.identity?.gameOfLife;
                        const slots = snapshot.settings.cycles.gameOfLife;
                        if (identity?.sources[0] === 'yours' && equal(identity.yoursRules, paint4) && equal(slots[0], paint4)) {
                            slots[0] = clone(defaultGameOfLifeRules);
                            identity.yoursRules = clone(defaultGameOfLifeRules);
                        }
                    }
                }
            }
            if ((value.defaultsVersion || 0) < 16) {
                const previousSources = [FORMER_PROFILE_ONE_CHI_FLOW, PROFILE_THREE_CHI_FLOW];
                for (const [index, sources] of previousSources.entries()) {
                    const previousSlots = chiFlowPresetSlots(sources, index === 1 ? 400 : undefined);
                    const profile = state.profiles[index];
                    for (const snapshot of [profile.saved, profile.draft]) {
                        const identity = snapshot.identity?.chiFlow;
                        if (!equal(snapshot.settings.cycles.chiFlow, previousSlots) ||
                            (identity && !equal(identity.sources, sources))) continue;
                        applyProfileChiFlow(snapshot, index);
                        if (identity) {
                            snapshot.identity.chiFlow.index = identity.index;
                            if (!equal(identity.yoursRules, previousSlots[0])) {
                                snapshot.identity.chiFlow.yoursRules = identity.yoursRules;
                            }
                        }
                    }
                }
            }
            if ((value.defaultsVersion || 0) < 17) {
                const previous = factoryProfileSnapshot(1, { legacySecond:true });
                const next = factoryProfileSnapshot(1, { legacyOrder:true });
                for (const kind of ['saved','draft']) state.profiles[1][kind] = validateProfileSnapshot(upgradeFactoryValues(state.profiles[1][kind],previous,next));
            }
            if (previousDefaultsVersion < 19) {
                const formerCombined = parkTessellationModes(DEFAULT_EVOLUTION_LAYOUT);
                for (const { settings } of [state.profiles[0].saved, state.profiles[0].draft]) {
                    const formerDefault = settings.evolutionSlots === undefined || equal(settings.evolutionSlots, DEFAULT_EVOLUTION_LAYOUT);
                    const formerCombinedDefault = equal(settings.evolutionSlots, formerCombined.slots) &&
                        equal(settings.evolutionTessellationHomes, formerCombined.homes);
                    if (formerDefault || formerCombinedDefault) {
                        settings.evolutionSlots = [...FORMER_PROFILE_ONE_DRAWER_LAYOUT];
                        delete settings.evolutionTessellationHomes;
                    }
                }
            }
            for (const profile of state.profiles) {
                profile.draft = withSavedSessionPreferences(profile.draft, profile.saved);
            }
            if ((value.defaultsVersion || 0) < 17) for(const index of [0,2]) for(const kind of ['saved','draft']) {
                if(state.profiles[index][kind].settings.startup.skipOpeningChoice===undefined) state.profiles[index][kind].settings.startup.skipOpeningChoice=storage.getItem('colorGridOpeningChoice')==='false';
            }
            restored = true;
        }
    } catch { storageError = true; }
    try {
        if (!restored && !storageError && storage?.getItem('colorGridOpeningChoice') === 'false') {
            for (const index of [0, 2]) for (const kind of ['saved', 'draft']) state.profiles[index][kind].settings.startup.skipOpeningChoice = true;
        }
    } catch { storageError = true; }
    // Preserve a manually enabled former browser switch only in the opening
    // profile. An absent old key was merely the former default, not a user edit.
    let legacySortStrip = false;
    try { legacySortStrip = (!restored || previousDefaultsVersion < 18) && storage?.getItem(SORT_STRIP_ALL_KEY) === 'true'; } catch {}
    const openingProfile = loadStartupProfile(storage ?? { getItem: () => null });
    for (const [index, profile] of state.profiles.entries()) for (const kind of ['saved', 'draft']) {
        if (!restored || profile[kind].settings.sortStripAllMethods === undefined) {
            profile[kind].settings.sortStripAllMethods = legacySortStrip && index === openingProfile;
        }
    }
    // Older profiles shared these preferences via browser storage. Start them
    // with the current device values, then let each profile retain its own.
    if (initial.settings.simulationPreferences) {
        for (const profile of state.profiles) for (const snapshot of [profile.saved, profile.draft]) {
            snapshot.settings.simulationPreferences = {
                ...initial.settings.simulationPreferences, ...snapshot.settings.simulationPreferences
            };
        }
    }
    function persist() {
        try {
            const stored = { ...state, profiles: state.profiles.map(profile => ({
                saved: profile.saved, draft: withSavedSessionPreferences(profile.draft, profile.saved)
            })) };
            storage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(stored));
            storageError = false; return true;
        }
        catch { storageError = true; return false; }
    }
    const needsStartupReset = state.profileOneStartupVersion < PROFILE_ONE_STARTUP_VERSION;
    if (needsStartupReset && protectedProfiles) [state.profiles[1], state.profiles[2]] = protectedProfiles;
    const upgradeSortDefaults = restored && previousDefaultsVersion < 21;
    const upgradeResonanceDefault = restored && previousDefaultsVersion < 26;
    if (upgradeResonanceDefault) {
        for (const profile of state.profiles) for (const {settings} of [profile.saved,profile.draft]) {
            const preferences=settings.simulationPreferences;
            if (preferences?.resonanceCycle) preferences.resonanceCycle=upgradeResonanceCycleDefault(preferences.resonanceCycle);
        }
    }
    if (upgradeSortDefaults) {
        for (const profile of state.profiles) for (const { settings } of [profile.saved, profile.draft]) {
            upgradeSortCycleDefaults(settings);
        }
    }
    const upgradeProfileThreeLayout = restored && previousDefaultsVersion < 22;
    if (upgradeProfileThreeLayout) {
        const combined = parkTessellationModes(DEFAULT_EVOLUTION_LAYOUT);
        const profile = state.profiles[2];
        for (const { settings } of [profile.saved, profile.draft]) {
            const { evolutionSlots, evolutionTessellationHomes } = settings;
            const usedDefault = (evolutionSlots === undefined || equal(evolutionSlots, DEFAULT_EVOLUTION_LAYOUT)) &&
                !Object.keys(evolutionTessellationHomes ?? {}).length;
            const usedCombinedDefault = equal(evolutionSlots, combined.slots) && equal(evolutionTessellationHomes, combined.homes);
            if (usedDefault || usedCombinedDefault) {
                settings.evolutionSlots = [...FOCUS_264_DRAWER_LAYOUT];
                delete settings.evolutionTessellationHomes;
            }
        }
    }
    const upgradeProfileThreeCircularCycle = restored && previousDefaultsVersion < 23;
    const upgradeProfileOneDefaults = restored && previousDefaultsVersion < 24;
    for (const [index, shouldUpgrade] of [[0, upgradeProfileOneDefaults], [2, upgradeProfileThreeCircularCycle]]) {
        if (!shouldUpgrade) continue;
        const profile = state.profiles[index];
        for (const kind of ['saved','draft']) {
            const preferences = profile[kind].settings.simulationPreferences ??= {};
            if (!preferences.circularCycle || equal(preferences.circularCycle, DEFAULT_VORTICES_CYCLE)) {
                preferences.circularCycle = [...PROFILE_CIRCLE_CYCLE];
                profile[kind] = validateProfileSnapshot(profile[kind]);
            }
        }
    }
    if (upgradeProfileOneDefaults) {
        for (const [index, previous, next] of [
            [0, FORMER_PROFILE_ONE_DRAWER_LAYOUT, FOCUS_264_DRAWER_LAYOUT],
            [2, FOCUS_264_DRAWER_LAYOUT, FORMER_PROFILE_ONE_DRAWER_LAYOUT]
        ]) {
            const { saved, draft } = state.profiles[index];
            const formerCombined = parkTessellationModes(previous);
            const nextCombined = parkTessellationModes(next);
            for (const { settings } of [saved, draft]) {
                const { evolutionSlots, evolutionTessellationHomes } = settings;
                if (equal(evolutionSlots, previous) && !Object.keys(evolutionTessellationHomes ?? {}).length) {
                    settings.evolutionSlots = [...next];
                    delete settings.evolutionTessellationHomes;
                } else if (equal(evolutionSlots, formerCombined.slots) && equal(evolutionTessellationHomes, formerCombined.homes)) {
                    settings.evolutionSlots = [...nextCombined.slots];
                    if (Object.keys(nextCombined.homes).length) settings.evolutionTessellationHomes = { ...nextCombined.homes };
                    else delete settings.evolutionTessellationHomes;
                }
            }
        }
    }
    const upgradeChiFlowDefault = restored && previousDefaultsVersion < 27;
    if (upgradeChiFlowDefault) {
        const formerSlots = chiFlowPresetSlots(FORMER_TOPOGRAPHY_CYCLE);
        for (const profile of state.profiles) for (const snapshot of [profile.saved, profile.draft]) {
            const slots = snapshot.settings.cycles.chiFlow;
            const identity = snapshot.identity?.chiFlow;
            if (!equal(slots, formerSlots) || (identity && !equal(identity.sources, FORMER_TOPOGRAPHY_CYCLE))) continue;
            slots[0] = clone(CHI_FLOW_PRESETS.Nova);
            if (identity) {
                identity.sources[0] = 'Nova';
                if (equal(identity.yoursRules, formerSlots[0])) identity.yoursRules = clone(CHI_FLOW_PRESETS.Nova);
            }
        }
    }
    if (needsStartupReset) {
        // Run before Startup draws the board. Never copy current browser preferences
        // into the new profile 1, and never apply this reset to existing profiles 2/3.
        state.profiles[0] = { saved: clone(factories[0]), draft: clone(factories[0]) };
        state.selected = 0;
        // Store the opening choice first. A failed profile write leaves the old
        // marker on disk, so the complete reset is retried on the next opening.
        if (saveStartupProfile(0, storage)) {
            state.profileOneStartupVersion = PROFILE_ONE_STARTUP_VERSION;
            if (!persist()) state.profileOneStartupVersion = 0;
        } else storageError = true;
    }
    if (state.profileOneEvolutionLayoutVersion < PROFILE_ONE_EVOLUTION_LAYOUT_VERSION) {
        const formerDualLayout = placePolyrhythmCircles(FOCUS_264_DRAWER_LAYOUT);
        for (const {settings} of [state.profiles[0].saved,state.profiles[0].draft]) {
            if (state.profileOneEvolutionLayoutVersion < 1) settings.evolutionOrientedLayout = true;
            const {evolutionSlots,evolutionTessellationHomes}=settings;
            const usedOlderDefault = state.profileOneEvolutionLayoutVersion < 2 &&
                (!evolutionSlots || equal(evolutionSlots,FOCUS_264_DRAWER_LAYOUT) || equal(evolutionSlots,formerDualLayout));
            if (!Object.keys(evolutionTessellationHomes??{}).length &&
                (usedOlderDefault || [OPALINE_TRANCE_DRAWER_LAYOUT, GOLDEN_MIDNIGHT_DRAWER_LAYOUT, JASMINE_DRAWER_LAYOUT, GEMS_DRAWER_LAYOUT].some(layout=>equal(evolutionSlots,layout)))) {
                settings.evolutionSlots=[...PROFILE_ONE_DRAWER_LAYOUT];
            }
        }
        state.profileOneEvolutionLayoutVersion = PROFILE_ONE_EVOLUTION_LAYOUT_VERSION;
        // Never persist over an unfinished Startup reset. Failed writes retry
        // from the old on-disk marker on the next opening.
        if (state.profileOneStartupVersion >= PROFILE_ONE_STARTUP_VERSION) persist();
    } else if ((upgradeChiFlowDefault || upgradeResonanceDefault || upgradeSortDefaults || upgradeProfileThreeLayout || upgradeProfileThreeCircularCycle || upgradeProfileOneDefaults) && !needsStartupReset) persist();
    function checkIndex(index) {
        if (!Number.isInteger(index) || index < 0 || index > 2) throw Error('Invalid profile');
    }
    return {
        restored,
        get storageError() { return storageError; },
        get selected() { return state.selected; },
        get openingProfile() { return state.profileOneStartupVersion < PROFILE_ONE_STARTUP_VERSION ? 0 : loadStartupProfile(storage); },
        draft(index = state.selected) { checkIndex(index); return clone(state.profiles[index].draft); },
        dirty(index) { checkIndex(index); return !equal(state.profiles[index].saved, state.profiles[index].draft); },
        modified(index) { checkIndex(index); return !equal(defaultComparable(state.profiles[index].draft, factories[index]), defaults[index]); },
        copyTo(index, value = this.draft()) {
            checkIndex(index);
            if (suspended || index === state.selected) throw Error('Cannot copy profile');
            const snapshot = validateProfileSnapshot(value);
            // Only the destination changes; the live profile and observation stay intact.
            state.profiles[index] = { saved: clone(snapshot), draft: clone(snapshot) };
            return persist();
        },
        capture(value, {savePulseCycle=false} = {}) {
            if (suspended) return false;
            const current = validateProfileSnapshot(value);
            const profile = state.profiles[state.selected];
            const draft = validateProfileSnapshot(mergeChanges(profile.draft, observed, current));
            observed = current;
            if (savePulseCycle) {
                const saved = profile.saved.settings;
                const cycle = current.settings.cycles.pulseSparks;
                if (cycle) saved.cycles.pulseSparks = clone(cycle);
                else delete saved.cycles.pulseSparks;
                if (current.settings.pulseControlPresets) saved.pulseControlPresets = clone(current.settings.pulseControlPresets);
                const {emissionInterval, showPulses} = saved.rules.pulseSparks ?? INITIAL_PULSE_RULES;
                saved.rules.pulseSparks = {...(current.settings.rules.pulseSparks ?? INITIAL_PULSE_RULES),emissionInterval,showPulses};
            }
            if (!savePulseCycle && equal(profile.draft, draft)) return false;
            profile.draft = draft;
            persist();
            return true;
        },
        observe(value) { observed = validateProfileSnapshot(value); },
        select(index) { checkIndex(index); state.selected = index; suspended = false; return persist(); },
        save() { if (suspended) throw Error('Cannot save during replay'); state.profiles[state.selected].saved = clone(state.profiles[state.selected].draft); return persist(); },
        replace(value) {
            const snapshot = validateProfileSnapshot(value);
            state.profiles[state.selected] = { saved: clone(snapshot), draft: snapshot };
            observed = clone(snapshot);
            return persist();
        },
        beginReplay(value) { this.capture(value); suspended = true; },
        endReplay(value) {
            try { this.observe(typeof value === 'function' ? value() : value); }
            finally { suspended = false; }
        },
        persist
    };
}

export function readProfileFile(text) {
    const snapshot = readWorkspaceSettingsFile(text);
    if (!Object.hasOwn(snapshot, 'identity')) return snapshot;
    if (!object(snapshot.identity)) throw new Error('Invalid profile identity');
    return validateProfileSnapshot(snapshot);
}

export function serializeProfileFile(snapshot) {
    const { settings, identity } = validateProfileSnapshot(snapshot);
    return serializeWorkspaceSettings(settings, identity);
}

// Resolve the configured opening profile before drawing the first frame, including migrations.
// The one-time profile-1 reset is persisted here before the board is drawn.
export function loadProfileStartup(fallback, storage) {
    const profiles = createProfileState({ settings: { ...defaultWorkspaceSettings(), startup: fallback } }, storage);
    return profiles.draft(profiles.openingProfile).settings.startup;
}
