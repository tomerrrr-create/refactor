import { loadToolbarCycle, persistToolbarCycle } from './toolbar-cycle-storage.js';

// The toolbar groups existing engines without changing their recording IDs.
export const VORTICES_MODES = Object.freeze({
    turbine2: {engine:'gravitationalSort', label:'spiral_turbine2'},
    flow: {engine:'ink', label:'help_ink'},
    left: {engine:'spiral', label:'spiral_left'},
    black_hole: {engine:'gravitationalSort', label:'spiral_black_hole'},
    a: {engine:'spiral', label:'spiral_a'},
    tornado: {engine:'spiral', label:'spiral_tornado'}
});
export const CIRCULAR_TOOLBAR_MODES = Object.freeze(['turbine2', 'flow', 'a', 'tornado', 'left', 'black_hole']);
export const VORTICES_CYCLE = Object.freeze(['off', ...CIRCULAR_TOOLBAR_MODES]);
export const VORTICES_SETTINGS_ENTRY_MODES = Object.freeze(CIRCULAR_TOOLBAR_MODES.filter(mode => mode !== 'flow'));
export const RESONANCE_MAPS = Object.freeze(['circular', 'grid', 'interference', 'diagonal', 'clouds', 'heart', 'cosmic']);

const cycleStorageKey = 'colorGridVorticesCycleV3';
export const LEGACY_CIRCULAR_TOOLBAR_MODES = ['turbine2', 'flow', 'black_hole', 'a', 'tornado', 'circular', 'cosmic', 'left'];
const previousDefault = ['turbine2', 'flow', 'circular', 'cosmic'];
export const DEFAULT_VORTICES_CYCLE = Object.freeze(['turbine2', 'flow', 'left', 'black_hole']);

export function normalizeCircularToolbarCycle(modes, legacy = false) {
    if (legacy && modes.length === previousDefault.length && previousDefault.every(mode => modes.includes(mode))) {
        return [...DEFAULT_VORTICES_CYCLE];
    }
    const enabled = CIRCULAR_TOOLBAR_MODES.filter(mode => modes.includes(mode));
    return VORTICES_SETTINGS_ENTRY_MODES.some(mode => enabled.includes(mode)) ? enabled : [...DEFAULT_VORTICES_CYCLE];
}

export function loadVorticesCycle(storage) {
    const saved = loadToolbarCycle(cycleStorageKey, CIRCULAR_TOOLBAR_MODES, [], storage);
    if (saved.length) return normalizeCircularToolbarCycle(saved);
    const previous = loadToolbarCycle('colorGridVorticesCycleV2', LEGACY_CIRCULAR_TOOLBAR_MODES, [], storage);
    const older = previous.length ? previous : loadToolbarCycle('colorGridVorticesCycleV1', LEGACY_CIRCULAR_TOOLBAR_MODES, [], storage);
    return normalizeCircularToolbarCycle(older, true);
}

export function persistVorticesCycle(enabledModes, storage) {
    persistToolbarCycle(cycleStorageKey, enabledModes, storage);
}

export function nextVorticesMode(current, enabledModes, playing) {
    const start = VORTICES_CYCLE.indexOf(current) + 1;
    const ordered = [...VORTICES_CYCLE.slice(start), ...VORTICES_CYCLE.slice(0, start)];
    return ordered.find(mode => mode === 'off' ? !playing : enabledModes.includes(mode));
}

export function vorticesModeFor(engine, mode) {
    if (engine === 'ink') return 'flow';
    return Object.hasOwn(VORTICES_MODES, mode) && VORTICES_MODES[mode].engine === engine ? mode : undefined;
}
