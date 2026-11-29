import { CYMATICS_RESONANCE_MAPS } from './cymatics-settings.js';
import { RESONANCE_MAPS } from './vortices-modes.js';
import { loadToolbarCycle, orderToolbarCycle, persistToolbarCycle } from './toolbar-cycle-storage.js';

export const RESONANCE_CYCLE_VERSIONS = RESONANCE_MAPS.map(name => CYMATICS_RESONANCE_MAPS[name]);
export const LEGACY_RESONANCE_CYCLE_VERSIONS = ['interference', 'heart', 'grid', 'diagonal', 'clouds'].map(name => CYMATICS_RESONANCE_MAPS[name]);
export const DEFAULT_RESONANCE_CYCLE = Object.freeze(RESONANCE_MAPS.filter(name => name !== 'grid' && name !== 'clouds').map(name => CYMATICS_RESONANCE_MAPS[name]));
const STORAGE_KEY = 'colorGridResonanceCycleV2';

export function orderResonanceCycle(modes) {
    const ordered = orderToolbarCycle(modes, RESONANCE_CYCLE_VERSIONS);
    return ordered.length ? ordered : [...DEFAULT_RESONANCE_CYCLE];
}

export function migrateResonanceCycle(modes) {
    const { circular, cosmic, clouds } = CYMATICS_RESONANCE_MAPS;
    const previousDefault = LEGACY_RESONANCE_CYCLE_VERSIONS.filter(version => version !== clouds);
    if (modes.length === previousDefault.length && previousDefault.every(version => modes.includes(version))) return [...DEFAULT_RESONANCE_CYCLE];
    return orderResonanceCycle([...modes, circular, cosmic]);
}

export function loadResonanceCycle(storage) {
    const saved = loadToolbarCycle(STORAGE_KEY, RESONANCE_CYCLE_VERSIONS, [], storage);
    if (saved.length) return saved;
    const previous = loadToolbarCycle('colorGridResonanceCycleV1', LEGACY_RESONANCE_CYCLE_VERSIONS, [], storage);
    return previous.length ? migrateResonanceCycle(previous) : [...DEFAULT_RESONANCE_CYCLE];
}

export const persistResonanceCycle = (modes, storage) => persistToolbarCycle(STORAGE_KEY, modes, storage);
