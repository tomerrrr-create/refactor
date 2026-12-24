import { CYMATICS_RESONANCE_MAPS } from './cymatics-settings.js';
import { RESONANCE_MAPS } from './vortices-modes.js';
import { loadToolbarCycle, orderToolbarCycle, persistToolbarCycle } from './toolbar-cycle-storage.js';

export const RESONANCE_CYCLE_VERSIONS = RESONANCE_MAPS.map(name => CYMATICS_RESONANCE_MAPS[name]);
export const LEGACY_RESONANCE_CYCLE_VERSIONS = ['interference', 'heart', 'grid', 'diagonal', 'clouds'].map(name => CYMATICS_RESONANCE_MAPS[name]);
export const DEFAULT_RESONANCE_CYCLE = Object.freeze([CYMATICS_RESONANCE_MAPS.cosmic,CYMATICS_RESONANCE_MAPS.circular]);
const PREVIOUS_DEFAULT = [3,4,1,7,6];
const STORAGE_KEY = 'colorGridResonanceCycleV3';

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

export function upgradeResonanceCycleDefault(modes) {
    return modes?.length===PREVIOUS_DEFAULT.length && PREVIOUS_DEFAULT.every(version=>modes.includes(version))
        ? [...DEFAULT_RESONANCE_CYCLE] : modes;
}

export function loadResonanceCycle(storage) {
    const saved = loadToolbarCycle(STORAGE_KEY, RESONANCE_CYCLE_VERSIONS, [], storage);
    if (saved.length) return saved;
    const previousCurrent = loadToolbarCycle('colorGridResonanceCycleV2', RESONANCE_CYCLE_VERSIONS, [], storage);
    if (previousCurrent.length) return upgradeResonanceCycleDefault(previousCurrent);
    const previous = loadToolbarCycle('colorGridResonanceCycleV1', LEGACY_RESONANCE_CYCLE_VERSIONS, [], storage);
    return previous.length ? migrateResonanceCycle(previous) : [...DEFAULT_RESONANCE_CYCLE];
}

export const persistResonanceCycle = (modes, storage) => persistToolbarCycle(STORAGE_KEY, modes, storage);
