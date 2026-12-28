// Toolbar identities only; existing engine, logger and button IDs stay unchanged.
export const PATTERN_EVOLUTIONS = Object.freeze([
    ['crystal', 'btnPenroseCrystal'], ['pinwheel-map', 'btnPinwheelTiles'],
    ['octagonal', 'btnOctagonalCrystal'], ['apollonian', 'btnTangentCircles'], ['voronoi', 'btnVoronoiCells']
].map(([id, button]) => Object.freeze({ id, button, key: `fibonacci_${id}` })));
export const TESSELLATION_MODES = Object.freeze(['crystal', 'octagonal', 'pinwheel-map']);
export const COMBINED_PATTERN_MEMBERS = Object.freeze(TESSELLATION_MODES.slice(1));
export const isPatternEvolution = id => PATTERN_EVOLUTIONS.some(pattern => pattern.id === id);

export const EVOLUTION_CATALOG = Object.freeze([
    ['dla','btnDla','help_dla'],['contour','btnContour','cracks_settings_title'],
    ['gameOfLife','btnGameOfLife','help_gameOfLife'],['brightnessEvo','btnBrightnessEvo','help_brightnessEvo'],
    ['islands','btnIslands','help_islands'],['spiral','btnSpiral','help_spiral'],
    ['magnet','btnMagnetModes','help_magnet'],['gravitationalSort','btnGravitationalSort','help_gravitationalSort'],
    ['sandpile','btnSandpile','help_sandpile'],['erosion','btnErosion','help_erosion'],
    ['breathe','btnShowBreatheMenu','help_breathe'],['turing','btnTuring','help_turing'],
    ['cymatics','btnCymatics','help_cymatics'],['nudgeBrighter','btnNudgeBrighter','help_nudge'],
    ['ink','btnInk','help_circular'],['colorVortices','btnColorVortices','help_ink'],['network','btnNetwork','help_network'],['fibonacci','btnFibonacci','help_fibonacci'],
    ['polyrhythm','btnPolyrhythm','help_polyrhythm']
].map(([id,button,key])=>Object.freeze({id,button,key})).concat(PATTERN_EVOLUTIONS, [Object.freeze({id:'tree',button:'btnTree',key:'help_tree'}),Object.freeze({id:'pulseSparks',button:'btnPulseSparks',key:'help_pulseSparks'}),Object.freeze({id:'polyrhythmCircles',button:'btnPolyrhythmCircles',key:'polyrhythm_circles',optional:true})]));
// Historical first-page order, retained for compatibility with ten-slot files.
export const DEFAULT_EVOLUTION_SLOTS = Object.freeze(EVOLUTION_CATALOG.slice(0,10).map(e=>e.id));
export const EVOLUTION_PAGE_SIZE = 10;
export const DRAWER_NAME_OPTIONS = Object.freeze([
    Object.freeze(['I', '1', 'Life', 'Nature', '']),
    Object.freeze(['II', '2', 'Pulse', 'Orb', '']),
    Object.freeze(['III', '3', 'Geometry', ''])
]);
export const MAX_DRAWER_NAME_LENGTH = 32;
export function normalizeCustomDrawerName(value) {
    if (typeof value !== 'string') return '';
    const name = value.trim();
    return name.length <= MAX_DRAWER_NAME_LENGTH && !/[\u0000-\u001f\u007f]/u.test(name) ? name : '';
}

const DRAWER_NAMES_KEY = 'colorGridEvolutionDrawerNamesV1';

export function loadDrawerNames(storage) {
    let saved;
    try {
        saved = JSON.parse((storage ?? localStorage).getItem(DRAWER_NAMES_KEY));
    } catch {}
    return DRAWER_NAME_OPTIONS.map((options, index) => {
        const name = Array.isArray(saved) ? saved[index] : undefined;
        const custom = normalizeCustomDrawerName(name?.custom);
        return custom ? { custom } : options.includes(name) ? name : '';
    });
}

export function persistDrawerNames(names, storage) {
    try {
        (storage ?? localStorage).setItem(DRAWER_NAMES_KEY, JSON.stringify(names));
    } catch {}
}

export const INTERNAL_NAV_SLOTS = Object.freeze([7,17,27]);
const requiredCatalog = EVOLUTION_CATALOG.filter(entry=>!entry.optional);
const previousCatalog = requiredCatalog.filter(({ id }) =>
    !isPatternEvolution(id) && !['tree','pulseSparks','polyrhythm','colorVortices'].includes(id));
const legacyPatternsPage = Object.freeze([...PATTERN_EVOLUTIONS.map(({ id }) => id), null, null, null, null, null]);
// Physical left-to-right order, shared by first launch, factory profiles and Reset.
export const DEFAULT_EVOLUTION_LAYOUT = Object.freeze([
    'sandpile', 'magnet', 'gameOfLife', 'brightnessEvo', 'islands',
    'nudgeBrighter', 'gravitationalSort', null, 'erosion', 'contour',
    'ink', 'dla', 'pulseSparks', 'network', 'turing',
    'cymatics', 'tree', null, 'fibonacci', 'spiral',
    'crystal', 'octagonal', 'apollonian', 'voronoi', 'pinwheel-map',
    'breathe', 'polyrhythm', null, null, 'colorVortices'
]);
export const EVOLUTION_DRAWER_SLOT_COUNT = DEFAULT_EVOLUTION_LAYOUT.length;
// Older ten/twenty-place preferences remain readable. Upgrade once: layouts
// already reserving the two navigation places keep their exact assignments.
function reserveNavigation(slots) {
    if(slots[7]===null&&slots[17]===null)return slots;
    const source=[...slots];
    slots[5]=source[6];slots[6]=source[7];slots[7]=null;slots[17]=null;
    for(const [id,preferred] of [[source[5],10],[source[17],18]]){
        if(id===null)continue;
        let at=slots[preferred]===null?preferred:slots.findIndex((v,i)=>i>=10&&v===null&&!INTERNAL_NAV_SLOTS.includes(i));
        if(at<0)at=slots.findIndex((v,i)=>v===null&&!INTERNAL_NAV_SLOTS.includes(i));
        slots[at]=id;
    }
    return slots;
}
export const evolutionControlId = id => id === 'nudgeDarker' ? 'nudgeBrighter' : id;
// Add the newly movable Nudge without moving any existing saved assignment.
function addNudge(slots) {
    if (!slots.includes('nudgeBrighter')) {
        const target = slots[18] === null ? 18 : slots.findIndex((v,i)=>v===null&&!INTERNAL_NAV_SLOTS.includes(i));
        slots[target] = 'nudgeBrighter';
    }
    return slots;
}
function addInk(slots) {
    if(!slots.includes('ink')){
        const target=slots[15]===null?15:slots.findIndex((id,i)=>id===null&&!INTERNAL_NAV_SLOTS.includes(i));
        if(target<0)throw new Error('No space for Ink');
        slots[target]='ink';
    }
    return slots;
}
function addNetwork(slots) {
    if(!slots.includes('network')) {
        const target=slots[10]===null?10:slots.findIndex((id,i)=>id===null&&!INTERNAL_NAV_SLOTS.includes(i));
        if(target<0)throw new Error('No space for Network');
        slots[target]='network';
    }
    return slots;
}
function addFibonacci(slots) {
    if (slots.includes('fibonacci')) return slots;
    const preferred = 15; // The legacy two-drawer layout's Fibonacci position.
    const target = slots[preferred] === null ? preferred : slots.findIndex((id, i) => id === null && !INTERNAL_NAV_SLOTS.includes(i));
    if (target < 0) throw new Error('No space for Fibonacci');
    slots[target] = 'fibonacci';
    return slots;
}
function addPulseSparks(slots) {
    if(slots.includes('pulseSparks'))return slots;
    let target=slots[25]===null?25:slots.findIndex((id,i)=>i>=20&&id===null&&!INTERNAL_NAV_SLOTS.includes(i));
    if(target<0)target=slots.findIndex((id,i)=>id===null&&!INTERNAL_NAV_SLOTS.includes(i));
    if(target<0)throw Error('No space for Pulse Sparks');slots[target]='pulseSparks';return slots;
}
function addTree(slots) {
    if(slots.includes('tree'))return addPulseSparks(slots);
    const target=slots[22]===null?22:slots.findIndex((id,i)=>i>=20&&id===null&&!INTERNAL_NAV_SLOTS.includes(i));
    const at=target>=0?target:slots.findIndex((id,i)=>id===null&&!INTERNAL_NAV_SLOTS.includes(i));
    if(at<0)throw Error('No space for Tree');slots[at]='tree';return addPulseSparks(slots);
}
function addPolyrhythm(slots) {
    if (slots.includes('polyrhythm')) return slots;
    const empty = slots[26] === null ? 26 : slots.findIndex((id, index) =>
        id === null && !INTERNAL_NAV_SLOTS.includes(index));
    // A full custom layout keeps every assignment. The new control joins the stockpile.
    slots[empty < 0 ? slots.length : empty] = 'polyrhythm';
    return slots;
}
function addColorVortices(slots) {
    if (slots.includes('colorVortices')) return slots;
    const empty = (id, index) => id === null && !INTERNAL_NAV_SLOTS.includes(index);
    let target = empty(slots[29], 29) ? 29 : slots.findIndex((id, index) => index >= 20 && empty(id, index));
    if (target < 0) target = slots.findIndex(empty);
    slots[target < 0 ? slots.length : target] = 'colorVortices';
    return slots;
}
export function placePolyrhythmCircles(slots) {
    if (slots.includes('polyrhythmCircles')) return slots;
    const start=Math.floor(slots.indexOf('polyrhythm')/EVOLUTION_PAGE_SIZE)*EVOLUTION_PAGE_SIZE;
    const empty=(id,index)=>id===null && !INTERNAL_NAV_SLOTS.includes(index);
    let target=slots.findIndex((id,index)=>index>=start && index<start+EVOLUTION_PAGE_SIZE && empty(id,index));
    if (target<0) target=slots.findIndex(empty);
    const layout=[...slots];
    layout[target<0?layout.length:target]='polyrhythmCircles';
    return layout;
}
export function validateEvolutionSlots(value=DEFAULT_EVOLUTION_LAYOUT) {
    if(!Array.isArray(value))throw new Error('Invalid evolution drawer slots');
    if (value.length >= EVOLUTION_DRAWER_SLOT_COUNT && value.length <= EVOLUTION_DRAWER_SLOT_COUNT + EVOLUTION_CATALOG.length) {
        const slots = Array.from(value, id => id === 'oil' ? null : evolutionControlId(id));
        if (slots.length === EVOLUTION_DRAWER_SLOT_COUNT) {
            const before = slots.filter(id => id !== null);
            const missing = requiredCatalog.filter(entry => !['polyrhythm', 'colorVortices'].includes(entry.id) && !before.includes(entry.id));
            if (missing.length && missing.every(entry => ['tree', 'pulseSparks'].includes(entry.id)) &&
                new Set(before).size === before.length) addTree(slots);
        }
        const assigned = addColorVortices(addPolyrhythm(slots)).filter(id => id !== null);
        if (new Set(assigned).size !== assigned.length || assigned.some(id=>!EVOLUTION_CATALOG.some(entry=>entry.id===id)) ||
            !requiredCatalog.every(({ id }) => assigned.includes(id)) || !INTERNAL_NAV_SLOTS.every(i => slots[i] === null) ||
            slots.slice(EVOLUTION_DRAWER_SLOT_COUNT).includes(null)) {
            throw new Error('Invalid evolution drawer slots');
        }
        return slots;
    }
    if(value.length===20){
        const slots=value.map(id=>id===null||id==='oil'?null:evolutionControlId(id));
        const assigned=slots.filter(id=>id!==null);
        if(new Set(assigned).size!==assigned.length||assigned.some(id=>!previousCatalog.some(e=>e.id===id)))throw new Error('Invalid evolution drawer slots');
        const missing=previousCatalog.filter(e=>!assigned.includes(e.id));
        if(missing.length===0)return addColorVortices(addPolyrhythm(addTree([...reserveNavigation(slots), ...legacyPatternsPage])));
        if(missing.every(e=>['nudgeBrighter','ink','network','fibonacci'].includes(e.id)))return addColorVortices(addPolyrhythm(addTree([...addFibonacci(addNetwork(addInk(reserveNavigation(addNudge(slots))))), ...legacyPatternsPage])));
        throw new Error('Invalid evolution drawer slots');
    }
    if(value.length!==10||new Set(value).size!==10||value.some(id=>id!=='oil'&&!previousCatalog.some(e=>e.id===evolutionControlId(id))))throw new Error('Invalid evolution drawer slots');
    // Historical ten-slot layouts could contain both Nudge directions. Keep the
    // first unified Nudge position and fill only the now-duplicate position.
    const seen=new Set(['oil']),slots=value.map(id=>{id=evolutionControlId(id);if(seen.has(id))return null;seen.add(id);return id;});
    for(let index=0;index<slots.length;index++)if(slots[index]===null)slots[index]=previousCatalog.find(e=>!slots.includes(e.id)).id;
    const remaining=previousCatalog.filter(e=>!['nudgeBrighter','ink','network','fibonacci'].includes(e.id)&&!slots.includes(e.id)).map(e=>e.id);
    return addColorVortices(addPolyrhythm(addTree([...addFibonacci(addNetwork(addInk(reserveNavigation(addNudge([...slots,...remaining,...Array(10-remaining.length).fill(null)]))))), ...legacyPatternsPage])));
}

// Keep controls moved to drawer three reachable when the feature is off.
// This is a view of the saved map. Re-enabling Patterns restores the saved places.
export function evolutionSlotOrder(slots, showPatterns) {
    const order = slots.slice(0, EVOLUTION_DRAWER_SLOT_COUNT).map((_, i) => i);
    if (showPatterns || slots.includes('pulseSparks')) return order;
    for (let from = 2 * EVOLUTION_PAGE_SIZE; from < order.length; from++) {
        const id = slots[from];
        if (!id || isPatternEvolution(id)) continue;
        const to = order.findIndex((source, i) => i < 2 * EVOLUTION_PAGE_SIZE && !INTERNAL_NAV_SLOTS.includes(i) && (slots[source] === null || isPatternEvolution(slots[source])));
        if(to>=0)[order[from], order[to]] = [order[to], order[from]];
    }
    return order;
}
export function validateTessellationHomes(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value) ||
        Object.entries(value).some(([id, index])=>!COMBINED_PATTERN_MEMBERS.includes(id) ||
            !Number.isInteger(index) || index<0 || index>=EVOLUTION_DRAWER_SLOT_COUNT || INTERNAL_NAV_SLOTS.includes(index)) ||
        new Set(Object.values(value)).size!==Object.keys(value).length) {
        throw Error('Invalid Tessellations return slots');
    }
    return {...value};
}

// The edit draft parks the merged members without discarding their former places.
export function parkTessellationModes(value, previousHomes = {}) {
    const slots=[...value], homes={...previousHomes};
    for (const id of COMBINED_PATTERN_MEMBERS) {
        const index=slots.indexOf(id);
        if (index<0 || index>=EVOLUTION_DRAWER_SLOT_COUNT) continue;
        homes[id]=index;
        slots[index]=null;
        slots.push(id);
    }
    return {slots,homes};
}

export function restoreTessellationModes(value, homes) {
    const slots=[...value];
    for (const [id, index] of Object.entries(homes)) {
        const from=slots.indexOf(id);
        if (from>=EVOLUTION_DRAWER_SLOT_COUNT && slots[index]===null) swapEvolutionSlots(slots,from,index);
    }
    return slots;
}

export function assignEvolutionSlot(value,slot,id) {
    const slots=validateEvolutionSlots(value);
    id=evolutionControlId(id);
    const previous=slots.indexOf(id);
    if(!Number.isInteger(slot)||slot<0||slot>=slots.length||INTERNAL_NAV_SLOTS.includes(slot)||previous<0)throw new Error('Invalid evolution drawer assignment');
    return swapEvolutionSlots(slots,previous,slot);
}
export function moveEvolutionSlot(value,from,to) {
    const slots=validateEvolutionSlots(value);
    if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || from >= slots.length ||
        to < 0 || to > slots.length || INTERNAL_NAV_SLOTS.includes(from) || INTERNAL_NAV_SLOTS.includes(to) ||
        slots[from] === null) throw new Error('Invalid evolution drawer move');
    return swapEvolutionSlots(slots,from,to);
}

function swapEvolutionSlots(slots,from,to) {
    // The map always exposes one empty stockpile destination after the saved IDs.
    if(to===slots.length)slots.push(null);
    [slots[from],slots[to]]=[slots[to],slots[from]];
    if(from>=EVOLUTION_DRAWER_SLOT_COUNT&&slots[from]===null)slots.splice(from,1);
    return slots;
}
