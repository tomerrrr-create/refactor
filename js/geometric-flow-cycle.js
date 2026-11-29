import { loadLegacyGeometricFlowCycle } from './gravity-cycle.js';
import { loadToolbarCycle, orderToolbarCycle, persistToolbarCycle } from './toolbar-cycle-storage.js';

export const GEOMETRIC_FLOW_MODES = Object.freeze(['radial', 'down']);
export const GEOMETRIC_FLOW_TOOLBAR_MODES = Object.freeze(['radial', 'left', 'down', 'pinwheel']);
export const DEFAULT_GEOMETRIC_FLOW_CYCLE = GEOMETRIC_FLOW_TOOLBAR_MODES;

const STORAGE_KEY = 'colorGridGeometricFlowCycleV4';
const cycle = ['off', ...GEOMETRIC_FLOW_TOOLBAR_MODES];

export function orderGeometricFlowModes(modes) {
    return orderToolbarCycle(modes, GEOMETRIC_FLOW_TOOLBAR_MODES);
}

export function loadGeometricFlowCycle(storage) {
    const saved = loadToolbarCycle(STORAGE_KEY, GEOMETRIC_FLOW_TOOLBAR_MODES, [], storage);
    if (saved.length) return saved;
    const previous = loadToolbarCycle('colorGridGeometricFlowCycleV3', GEOMETRIC_FLOW_MODES, [], storage);
    return normalizeGeometricFlowToolbarCycle(previous.length ? previous : loadLegacyGeometricFlowCycle(storage), true);
}

export function normalizeGeometricFlowToolbarCycle(modes, legacy = false) {
    const enabled = orderGeometricFlowModes(modes);
    if (!enabled.length || legacy && enabled.join(',') === GEOMETRIC_FLOW_MODES.join(',')) {
        return [...DEFAULT_GEOMETRIC_FLOW_CYCLE];
    }
    return enabled;
}

export function persistGeometricFlowCycle(modes, storage) {
    persistToolbarCycle(STORAGE_KEY, modes, storage);
}

export function nextGeometricFlowMode(current, enabled, playing) {
    const start = Math.max(1, cycle.indexOf(current) + 1);
    for (let offset = 0; offset < cycle.length; offset++) {
        const mode = cycle[(start + offset) % cycle.length];
        if (mode === 'off' ? !playing : enabled.includes(mode)) return mode;
    }
    return 'off';
}
