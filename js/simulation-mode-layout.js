import { DEFAULT_GRAVITY_CYCLE, GRAVITY_MODES, GRAVITY_TOOLBAR_MODES } from './gravity-cycle.js';
import { DEFAULT_GEOMETRIC_FLOW_CYCLE, GEOMETRIC_FLOW_TOOLBAR_MODES } from './geometric-flow-cycle.js';
import { CIRCULAR_TOOLBAR_MODES, DEFAULT_VORTICES_CYCLE, RESONANCE_MAPS, VORTICES_MODES } from './vortices-modes.js';
import { CYMATICS_RESONANCE_MAPS } from './cymatics-settings.js';
import { DEFAULT_RESONANCE_CYCLE, LEGACY_RESONANCE_CYCLE_VERSIONS } from './resonance-cycle.js';

export const MODE_LAYOUT_KEY = 'colorGridSimulationModeLayoutV1';
export const MODE_FAMILIES = {
    gravitationalSort: { label: 'gs_modal_title', button: 'btnGravitationalSort', modes: GRAVITY_TOOLBAR_MODES, cycle: DEFAULT_GRAVITY_CYCLE },
    spiral: { label: 'spiral_modal_title', button: 'btnSpiral', modes: GEOMETRIC_FLOW_TOOLBAR_MODES, cycle: DEFAULT_GEOMETRIC_FLOW_CYCLE },
    ink: { label: 'vortices_cycle_title', button: 'btnInk', modes: CIRCULAR_TOOLBAR_MODES, cycle: DEFAULT_VORTICES_CYCLE },
    cymatics: { label: 'tooltip_cymatics', button: 'btnCymatics', modes: RESONANCE_MAPS,
        cycle: RESONANCE_MAPS.filter(mode => DEFAULT_RESONANCE_CYCLE.includes(CYMATICS_RESONANCE_MAPS[mode])) }
};
export const MODE_FAMILY_IDS = Object.keys(MODE_FAMILIES);
const gravityIcons = ['Up', 'Right', 'Horizontal', 'Vertical', 'Diagonal', 'DiagonalMirror', 'CenterX', 'Pinwheel', 'ReverseUp', 'ReverseRight'];
const gravityLabels = {
    horizontal_gravity: 'spiral_horizontal', vertical_gravity: 'spiral_vertical',
    triangle_gravity: 'spiral_diagonal', triangle_gravity_mirror: 'spiral_diagonal_mirror',
    center_x: 'gs_direction_center_x', pinwheel: 'spiral_b'
};
export const LAYOUT_MODES = new Map([
    ...GRAVITY_MODES.map((id, index) => [id, { origin: 'gravitationalSort', label: gravityLabels[id] ?? 'gs_direction_' + id, selector: id === 'pinwheel' ? '#iconSpiralB' : '#iconGs' + gravityIcons[index] }]),
    ['radial', { origin: 'spiral', label: 'spiral_radial', selector: '#iconSpiralRadial' }],
    ['down', { origin: 'spiral', label: 'spiral_down', selector: '#iconSpiralDown' }],
    ...RESONANCE_MAPS.map(id => [id, { origin: 'cymatics', label: 'cymatics_map_' + id, selector: '#btnCymatics > [data-cymatics-map-icon="' + id + '"]' }]),
    ...Object.entries(VORTICES_MODES).map(([id, { label }]) => [id, {
        origin: 'ink', label, selector: id === 'left' ? '#iconSpiralTurbine' : '#btnInk [data-vortices-icon="' + id + '"]'
    }])
]);

export function createModeLayout(cycles = {}) {
    return { version: 1, families: Object.fromEntries(MODE_FAMILY_IDS.map(id => {
        const family = MODE_FAMILIES[id];
        const enabled = cycles[id] ?? family.cycle;
        return [id, family.modes.map(mode => ({ id: mode, inCycle: enabled.includes(mode) }))];
    })) };
}

export function validateModeLayout(value) {
    if (value?.version !== 1 || !value.families) return null;
    const legacy = !Object.hasOwn(value.families, 'cymatics');
    const familyIds = legacy ? MODE_FAMILY_IDS.filter(id => id !== 'cymatics') : MODE_FAMILY_IDS;
    if (Object.keys(value.families).length !== familyIds.length) return null;
    const legacyResonanceMaps = legacy
        ? RESONANCE_MAPS.filter(id => LEGACY_RESONANCE_CYCLE_VERSIONS.includes(CYMATICS_RESONANCE_MAPS[id]))
        : [];
    const seen = new Set();
    let retiredFlowSeen = false;
    const families = {};
    for (const family of familyIds) {
        const entries = value.families[family];
        if (!Array.isArray(entries) || entries.length > LAYOUT_MODES.size + 1) return null;
        const modes = [];
        for (const entry of entries) {
            // Color Vortices now uses a standalone pad outside the movable families.
            if (entry?.id === 'flow') {
                if (retiredFlowSeen || typeof entry.inCycle !== 'boolean') return null;
                retiredFlowSeen = true;
                continue;
            }
            const metadata = LAYOUT_MODES.get(entry?.id);
            if (!metadata || legacyResonanceMaps.includes(entry.id) || typeof entry.inCycle !== 'boolean' || seen.has(entry.id)) return null;
            seen.add(entry.id);
            modes.push({ id: entry.id, inCycle: entry.inCycle });
        }
        families[family] = modes;
    }
    if (seen.size !== LAYOUT_MODES.size - legacyResonanceMaps.length) return null;
    // Older layouts had no Resonance family. Preserve the cycle they inherited at the time.
    if (legacy) {
        const order=['circular','grid','interference','diagonal','clouds','heart','cosmic'];
        families.cymatics=order.filter(id=>!seen.has(id)).map(id=>({id,inCycle:id!=='grid' && id!=='clouds'}));
    }
    return { version: 1, families };
}

export function loadModeLayout(storage) {
    try {
        return validateModeLayout(JSON.parse((storage ?? localStorage).getItem(MODE_LAYOUT_KEY)));
    } catch {
        return null;
    }
}

export function nextLayoutMode(entries, current, remembered, playing) {
    const enabled = entries.filter(entry => entry.inCycle).map(entry => entry.id);
    if (!enabled.length) return undefined;
    if (!current) return enabled.includes(remembered) ? remembered : enabled[0];
    const position = entries.findIndex(entry => entry.id === current);
    const next = entries.slice(position + 1).find(entry => entry.inCycle);
    return next?.id ?? (playing ? enabled[0] : 'off');
}

export function modeLayoutIcon(mode) {
    const metadata = LAYOUT_MODES.get(mode);
    if (!metadata) return null;
    const svg = document.querySelector(metadata.selector);
    if (!svg) return null;
    const copy = svg.cloneNode(true);
    copy.removeAttribute('id');
    copy.removeAttribute('data-vortices-icon');
    copy.removeAttribute('data-cymatics-map-icon');
    copy.style.removeProperty('display');
    const badge = copy.querySelector('.vortices-tornado-badge');
    if (mode === 'tornado') badge?.classList.remove('vortices-tornado-badge');
    else badge?.remove();
    copy.setAttribute('aria-hidden', 'true');
    return copy;
}
