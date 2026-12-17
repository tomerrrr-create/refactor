// An excitable eight-neighbor medium. Signals carry emission identities so
// branches of one wave do not collide with themselves. Runtime is explicit.
import { hexToRgb } from '../colors.js';

export const PULSE_INTERVAL = 8;
export const PULSE_LIFETIME = 12;
export const PULSE_MAX_COLLISION_STEP = 132;
export const DEFAULT_SQUARE_IMPACT = 1;
const LOTUS_TRAIL_LENGTH = 11;
export const LOTUS_TRAIL_VERSION = 3;
const LOTUS_TRAIL_CHANCE = 1 / 5;
const REFRACTORY = 4;
const RECOVERY_RANK_SPAN = 4;
const LEGACY_EMISSION_LIMIT = 500;
export const PULSE_MIN_EMISSION_COOLDOWN = REFRACTORY;
export const PULSE_MAX_EMISSION_COOLDOWN = 60;
const NEIGHBORS = [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
const SIDE_NEIGHBORS = NEIGHBORS.slice(0,4);
const DIAGONAL_NEIGHBORS = NEIGHBORS.slice(4);
const norm = (value, length) => ((value % length) + length) % length;
const integer = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;

const PULSE_PRESET_BASELINE = Object.freeze({primePrime:1,fibonacciFibonacci:1,primeFibonacci:1,sourceMode:'both'});
const LEGACY_PULSE_PRESETS = {
    fibonacciEcho: [1,3].map(fibonacciFibonacci=>({...PULSE_PRESET_BASELINE,sourceMode:'fibonacci',fibonacciFibonacci})),
    primeOrbit: [{...PULSE_PRESET_BASELINE,sourceMode:'prime',primePrime:2}],
    classic: [{...PULSE_PRESET_BASELINE,primePrime:2,fibonacciFibonacci:-2,primeFibonacci:0}],
    rendezvous: [5,1].map(primeFibonacci=>({primePrime:0,fibonacciFibonacci:0,primeFibonacci,sourceMode:'both'}))
};
export const PULSE_NEIGHBOR_OPTIONS = Object.freeze(['all','farthest']);
const PULSE_NEIGHBOR_MODES = [...PULSE_NEIGHBOR_OPTIONS,'orthogonal','diagonal','random','random-eligible'];
const SINGLE_NEIGHBOR_MODES = ['random','random-eligible','farthest'];
const PULSE_RULE_BASELINE = Object.freeze({...PULSE_PRESET_BASELINE,offsetMode:'accumulate',showPulses:false,collisionPolicy:'priority',emissionInterval:PULSE_INTERVAL,emissionJitter:false,collisionSpread:false,collisionNeighborMode:'all',emissionCooldown:PULSE_MIN_EMISSION_COOLDOWN,colorRecovery:false,advanceOnEmission:false,limitEmissions:false,emissionLimit:LEGACY_EMISSION_LIMIT,singlePointCollisions:false,fibonacciImpact:false});
export const PULSE_PRESETS = Object.freeze(Object.fromEntries(Object.entries({
    classic:{primePrime:2,fibonacciFibonacci:-2,primeFibonacci:0,sourceMode:'square',squareImpact:5},
    interactions:{fibonacciFibonacci:2,primeFibonacci:3},
    undertow:{primePrime:4,fibonacciFibonacci:-8,primeFibonacci:0},
    counterpoint:{primePrime:2,fibonacciFibonacci:2,primeFibonacci:-10},
    primeOrbit:{sourceMode:'prime',primePrime:5},
    fibonacciEcho:{sourceMode:'fibonacci',fibonacciFibonacci:5},
    rendezvous:{primePrime:0,fibonacciFibonacci:0,primeFibonacci:3},
    jasmineEcho:{primePrime:0,fibonacciFibonacci:23,primeFibonacci:1},
    crosscurrent:{primePrime:3,fibonacciFibonacci:-11,primeFibonacci:-2}
}).map(([id,overrides])=>[id,Object.freeze({...PULSE_PRESET_BASELINE,...overrides})])));
const LEGACY_PULSE_PRESET_CYCLE = ['rendezvous', 'fibonacciEcho', 'classic'];
const PREVIOUS_PULSE_PRESET_CYCLE = ['primeOrbit', 'fibonacciEcho', 'undertow', 'rendezvous'];
const VERSION_THREE_PULSE_CYCLE = ['fibonacciEcho', 'primeOrbit', 'rendezvous', 'crosscurrent'];
const VERSION_FOUR_PULSE_CYCLE = ['fibonacciEcho', 'primeOrbit', 'rendezvous', 'classic'];
const VERSION_FIVE_PULSE_CYCLE = ['fibonacciEcho', 'primeOrbit', 'interactions', 'classic'];
const VERSION_FIVE_SLOT_ORDER = [2, 3, 0, 1];
const VERSION_SIX_SLOT_ORDER = [3, 0, 1, 2];
export const PULSE_PRESET_CYCLE = Object.freeze(VERSION_FIVE_SLOT_ORDER.map(index => VERSION_FIVE_PULSE_CYCLE[index]));
export const PULSE_CYCLE_VERSION = 8;
export const DEFAULT_PULSE_RULES = Object.freeze({...PULSE_RULE_BASELINE,...PULSE_PRESETS.rendezvous});
export const FORMER_PULSE_CONTROL_DEFAULTS = Object.freeze({...PULSE_RULE_BASELINE,
    emissionCooldown:PULSE_MAX_EMISSION_COOLDOWN,singlePointCollisions:true});
export const FORMER_INTERACTIONS_CONTROLS = Object.freeze({...PULSE_RULE_BASELINE,
    emissionCooldown:PULSE_MAX_EMISSION_COOLDOWN,collisionSpread:true,colorRecovery:true});
export const INITIAL_PULSE_RULES = Object.freeze({...PULSE_RULE_BASELINE,...PULSE_PRESETS.interactions,
    emissionCooldown:PULSE_MAX_EMISSION_COOLDOWN,advanceOnEmission:true,colorRecovery:true,singlePointCollisions:true,emissionLimit:null});
export const PULSE_SOURCE_MASKS = Object.freeze({
    both:3, prime:1, fibonacci:2, square:4, 'prime-square':5, 'fibonacci-square':6, all:7
});
export const PULSE_SOURCE_MODES = Object.freeze(Object.keys(PULSE_SOURCE_MASKS));
export const PULSE_OFFSET_MODES = Object.freeze(['off','accumulate','return']);
export function isPulseEmissionInterval(value) {
    return integer(value,1,Number.MAX_SAFE_INTEGER);
}

// Null follows the current palette. A number is an explicit per-slot target.
export function pulseEmissionLimitForPalette(limit, paletteSize) {
    return limit ?? (paletteSize <= 64 ? 10 : 20);
}

export function validatePulseRules(value=DEFAULT_PULSE_RULES) {
    if(!value || typeof value!=='object' || Array.isArray(value) || Object.keys(value).some(key=>
        key!=='mixed'&&key!=='fibonacciImpactVersion'&&key!=='lotusTrailVersion'&&key!=='squareImpact'&&!Object.hasOwn(DEFAULT_PULSE_RULES,key)))throw Error('Invalid pulse rules');
    const rules={...PULSE_RULE_BASELINE,...value};
    if (typeof rules.emissionJitter !== 'boolean') throw Error('Invalid pulse emission jitter');
    if (typeof rules.collisionSpread !== 'boolean') throw Error('Invalid pulse collision spread');
    if (typeof rules.colorRecovery !== 'boolean') throw Error('Invalid Pulse Sparks color recovery');
    if (typeof rules.advanceOnEmission !== 'boolean') throw Error('Invalid Pulse Sparks advance on emission');
    if (typeof rules.limitEmissions !== 'boolean' ||
        (rules.emissionLimit !== null && !integer(rules.emissionLimit, 1, Number.MAX_SAFE_INTEGER))) {
        throw Error('Invalid Pulse Sparks emission limit');
    }
    if (typeof rules.singlePointCollisions !== 'boolean') throw Error('Invalid Pulse Sparks single-point collision setting');
    // Keep the saved switch key while replacing the experimental Fibonacci rule.
    if (typeof rules.fibonacciImpact !== 'boolean') throw Error('Invalid Pulse Sparks lotus setting');
    if (rules.squareImpact !== undefined && !integer(rules.squareImpact,-PULSE_MAX_COLLISION_STEP,PULSE_MAX_COLLISION_STEP)) {
        throw Error('Invalid Pulse Sparks square impact setting');
    }
    delete rules.fibonacciImpactVersion;
    if (rules.lotusTrailVersion !== undefined && ![1,2,LOTUS_TRAIL_VERSION].includes(rules.lotusTrailVersion)) {
        throw Error('Invalid Pulse Sparks lotus trail version');
    }
    if (!PULSE_NEIGHBOR_MODES.includes(rules.collisionNeighborMode)) throw Error('Invalid Pulse Sparks neighbor mode');
    if (!integer(rules.emissionCooldown,PULSE_MIN_EMISSION_COOLDOWN,PULSE_MAX_EMISSION_COOLDOWN)) {
        throw Error('Invalid Pulse Sparks emission cooldown');
    }
    // Old recorded rules retain their four-rule numeric-maximum semantics.
    if(!Object.hasOwn(value,'collisionPolicy')&&Object.hasOwn(value,'mixed'))rules.collisionPolicy='legacy';
    if(!isPulseEmissionInterval(rules.emissionInterval)||!['priority','legacy'].includes(rules.collisionPolicy)||!PULSE_SOURCE_MODES.includes(rules.sourceMode) || typeof rules.showPulses!=='boolean' || !PULSE_OFFSET_MODES.includes(rules.offsetMode) || ['primePrime','fibonacciFibonacci','primeFibonacci'].some(key=>!integer(rules[key],-PULSE_MAX_COLLISION_STEP,PULSE_MAX_COLLISION_STEP)) || (Object.hasOwn(value,'mixed')&&!integer(value.mixed,-264,264)))throw Error('Invalid pulse rules');
    if(rules.collisionPolicy==='legacy')rules.mixed=value.mixed??1;else delete rules.mixed;
    return rules;
}

export function pulseNeighborPreference(mode) {
    return PULSE_NEIGHBOR_OPTIONS.includes(mode) ? mode : INITIAL_PULSE_RULES.collisionNeighborMode;
}

export function validatePulsePreferences(value = INITIAL_PULSE_RULES) {
    const rules = validatePulseRules(value);
    delete rules.lotusTrailVersion;
    rules.collisionNeighborMode = pulseNeighborPreference(rules.collisionNeighborMode);
    if (!Object.hasOwn(value,'emissionLimit')) rules.emissionLimit = INITIAL_PULSE_RULES.emissionLimit;
    if (!Object.hasOwn(value,'emissionCooldown')) rules.emissionCooldown = INITIAL_PULSE_RULES.emissionCooldown;
    for (const key of ['emissionJitter','collisionSpread','colorRecovery','advanceOnEmission','singlePointCollisions']) {
        if (!Object.hasOwn(value,key)) rules[key] = FORMER_PULSE_CONTROL_DEFAULTS[key];
    }
    return rules;
}
export const DEFAULT_PULSE_CYCLE_SLOTS = Object.freeze(PULSE_PRESET_CYCLE.map(id => PULSE_PRESETS[id]));

const PULSE_SLOT_CONTROL_KEYS = Object.freeze([
    'emissionJitter', 'collisionSpread', 'colorRecovery', 'advanceOnEmission', 'limitEmissions',
    'singlePointCollisions', 'fibonacciImpact', 'emissionCooldown', 'emissionLimit', 'collisionNeighborMode'
]);

export function pulseSlotControls(rules) {
    const controls = Object.fromEntries(PULSE_SLOT_CONTROL_KEYS.map(key => [key, rules[key]]));
    controls.collisionNeighborMode = pulseNeighborPreference(controls.collisionNeighborMode);
    return controls;
}

export function pulseFactorySlotControls(preset) {
    const rules = preset === 'interactions' ? INITIAL_PULSE_RULES : FORMER_PULSE_CONTROL_DEFAULTS;
    return pulseSlotControls({...rules,emissionLimit:INITIAL_PULSE_RULES.emissionLimit});
}

export function withPulseCycleControls(cycle, legacyRules) {
    return {...cycle, slots:cycle.slots.map(slot => ({
        ...slot, controls:slot.controls || legacyRules
            ? pulseSlotControls(slot.controls ?? legacyRules) : pulseFactorySlotControls(pulsePresetForRules(slot))
    }))};
}

export function pulseCycleSlotRules({controls, ...rules}) {
    return {...rules, ...controls};
}

export function rememberPulseNamedPreset(presets, id, slot) {
    if (!Object.hasOwn(PULSE_PRESETS, id)) return;
    const factory = PULSE_PRESETS[id];
    const factoryControls = pulseFactorySlotControls(id);
    const hasFactoryControls = PULSE_SLOT_CONTROL_KEYS.every(key => slot.controls[key] === factoryControls[key]);
    if (hasFactoryControls && matchesPulsePreset(slot, factory) && slot.squareImpact === factory.squareImpact) {
        delete presets[id];
    } else {
        presets[id] = structuredClone(slot);
    }
}

function validatePulseSlot({controls, ...rules}) {
    const slot = pulseSlotRules(validatePulseRules(rules));
    if (controls === undefined) return slot;
    if (!controls || Object.keys(controls).length !== PULSE_SLOT_CONTROL_KEYS.length ||
        !PULSE_SLOT_CONTROL_KEYS.every(key => Object.hasOwn(controls, key))) {
        throw Error('Invalid Pulse Sparks cycle controls');
    }
    return {...slot, controls:pulseSlotControls(validatePulseRules(controls))};
}

function applyPulseSlotPreset({controls}, preset) {
    return controls === undefined ? {...preset} : {...preset, controls};
}

function pulseSlotRules(rules) {
    const { primePrime, fibonacciFibonacci, primeFibonacci, sourceMode, squareImpact } = rules;
    return { primePrime, fibonacciFibonacci, primeFibonacci, sourceMode,
        ...(squareImpact === undefined ? {} : {squareImpact}) };
}

export function capturePulseCycleSlot(rules) {
    return {...pulseSlotRules(rules),controls:pulseSlotControls(rules)};
}

function matchesPulsePreset(rules, preset) {
    return Object.keys(preset).every(key => preset[key] === rules[key]);
}

export function pulsePresetForRules(rules) {
    if (rules.collisionPolicy === 'legacy') return undefined;
    return Object.keys(PULSE_PRESETS).find(id => matchesPulsePreset(rules, PULSE_PRESETS[id])) ??
        Object.keys(LEGACY_PULSE_PRESETS).find(id => LEGACY_PULSE_PRESETS[id].some(preset=>matchesPulsePreset(rules,preset)));
}

export function validatePulseCycle(value) {
    const slotCount = value?.slots?.length;
    const version = value?.version;
    const formerCycle = version === 5 ? VERSION_FIVE_PULSE_CYCLE : version === 4 ? VERSION_FOUR_PULSE_CYCLE : version === 3 ? VERSION_THREE_PULSE_CYCLE : slotCount === LEGACY_PULSE_PRESET_CYCLE.length
        ? LEGACY_PULSE_PRESET_CYCLE : PREVIOUS_PULSE_PRESET_CYCLE;
    const expectedCount = [6,7,PULSE_CYCLE_VERSION].includes(version) ? PULSE_PRESET_CYCLE.length : formerCycle.length;
    if (!Array.isArray(value?.slots) || ![undefined,3,4,5,6,7,PULSE_CYCLE_VERSION].includes(version) || slotCount !== expectedCount ||
        !Array.isArray(value.sources) || value.sources.length !== slotCount || !integer(value.index, 0, slotCount - 1)) {
        throw Error('Invalid Pulse Sparks cycle');
    }
    const slots = value.slots.map(validatePulseSlot);
    let presets;
    if (value.presets !== undefined) {
        if (!value.presets || typeof value.presets !== 'object' || Array.isArray(value.presets)) {
            throw Error('Invalid Pulse Sparks presets');
        }
        presets = Object.fromEntries(Object.entries(value.presets).map(([id, rules]) => {
            if (!Object.hasOwn(PULSE_PRESETS, id)) throw Error('Invalid Pulse Sparks preset');
            const preset = validatePulseSlot(rules);
            if (!preset.controls) throw Error('Missing Pulse Sparks preset controls');
            return [id, preset];
        }));
    }
    const sources = value.sources.map((source,index) => {
        if (typeof source !== 'string' || (source !== 'custom-' + index && !Object.hasOwn(PULSE_PRESETS,source))) {
            throw Error('Invalid Pulse Sparks preset');
        }
        return source;
    });
    if (![5,6,7,PULSE_CYCLE_VERSION].includes(version)) {
        // Refresh inherited positions while keeping personal assignments and the selected slot.
        VERSION_FIVE_PULSE_CYCLE.forEach((id, index) => {
            const former = formerCycle[index];
            if (former && (sources[index] !== former || pulsePresetForRules(slots[index]) !== former)) return;
            sources[index] = id;
            slots[index] = applyPulseSlotPreset(slots[index] ?? {}, PULSE_PRESETS[id]);
        });
    }
    sources.forEach((id, index) => {
        if (!slots[index].controls && LEGACY_PULSE_PRESETS[id]?.some(preset=>matchesPulsePreset(slots[index],preset))) {
            slots[index] = applyPulseSlotPreset(slots[index], PULSE_PRESETS[id]);
        }
    });
    const order = [7,PULSE_CYCLE_VERSION].includes(version) ? [0, 1, 2, 3] : version === 6 ? VERSION_SIX_SLOT_ORDER : VERSION_FIVE_SLOT_ORDER;
    const formerFirst = slots[order[0]];
    const formerDefaults = version === 7 ? FORMER_INTERACTIONS_CONTROLS : FORMER_PULSE_CONTROL_DEFAULTS;
    if (version !== PULSE_CYCLE_VERSION && sources[order[0]] === 'interactions' && !presets?.interactions &&
        matchesPulsePreset(formerFirst,PULSE_PRESETS.interactions) && formerFirst.controls &&
        PULSE_SLOT_CONTROL_KEYS.every(key => formerFirst.controls[key] === formerDefaults[key])) {
        formerFirst.controls = pulseFactorySlotControls('interactions');
    }
    return {version:PULSE_CYCLE_VERSION,slots:order.map(index=>slots[index]),
        sources:order.map((index, position)=>sources[index] === 'custom-' + index ? 'custom-' + position : sources[index]),
        index:order.indexOf(value.index),
        ...(presets && Object.keys(presets).length ? {presets} : {})};
}

export function createPulseCycle(rules = INITIAL_PULSE_RULES) {
    const slots = DEFAULT_PULSE_CYCLE_SLOTS.map(slot => ({...slot}));
    const sources = [...PULSE_PRESET_CYCLE];
    const preset = pulsePresetForRules(rules);
    const index = Math.max(0,PULSE_PRESET_CYCLE.indexOf(preset));
    slots[index] = pulseSlotRules(validatePulseRules(rules));
    sources[index] = preset ?? 'custom-' + index;
    return {version:PULSE_CYCLE_VERSION,slots,sources,index};
}

export function pulseTypes(length,sourceMode='both') {
    if(!PULSE_SOURCE_MODES.includes(sourceMode))throw Error('Invalid pulse sources');
    const selected = new Uint8Array(length+1);
    const allowed = PULSE_SOURCE_MASKS[sourceMode];
    if (allowed & 2) for(let a=1,b=2;a<=length;[a,b]=[b,a+b])selected[a]|=2;
    if (allowed & 1) for(let value=2;value<=length;value++) {
        let prime=true;
        for(let divisor=2;divisor*divisor<=value;divisor++)if(value%divisor===0){prime=false;break;}
        if(prime)selected[value]|=1;
    }
    if (allowed & 4) for(let root=1;root*root<=length;root++)selected[root*root]|=4;
    return selected;
}
export const pulseOrdinals = length => pulseTypes(length).map(value=>value?1:0);

const collisionPriority=(first,second)=>((first|second)&4)?4:((first&1)&&(second&2))||((first&2)&&(second&1))?3:((first&2)&&(second&2))?2:1;
export function pulseCollisionAdvance(first,second,rules=DEFAULT_PULSE_RULES) {
    if ((first|second)&4) return rules.squareImpact ?? DEFAULT_SQUARE_IMPACT;
    if(rules.collisionPolicy==='legacy'||(!rules.collisionPolicy&&Object.hasOwn(rules,'mixed'))){
        if(first===3||second===3)return rules.mixed;
        return first===second?(first===1?rules.primePrime:rules.fibonacciFibonacci):rules.primeFibonacci;
    }
    return rules[['primePrime','fibonacciFibonacci','primeFibonacci'][collisionPriority(first,second)-1]];
}

function emissionPhase(index,interval) {
    const value = Math.imul(index + 1, 0x9e3779b9);
    return ((value ^ (value >>> 16)) >>> 0) % interval;
}

export function pulseUsesSeed(rules) {
    return rules.fibonacciImpact || rules.limitEmissions || rules.emissionJitter ||
        (rules.collisionSpread && SINGLE_NEIGHBOR_MODES.includes(rules.collisionNeighborMode));
}

function pulseRoll(seed, index, cycle) {
    const cycleHash = Math.imul(cycle, 0x85ebca6b) ^ Math.imul(Math.floor(cycle / 0x100000000), 0xc2b2ae35);
    let hash = seed ^ Math.imul(index + 1, 0x9e3779b9) ^ cycleHash;
    hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
    hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b);
    return (hash ^ (hash >>> 16)) >>> 0;
}

function toOklab(hex) {
    const [r,g,b] = hexToRgb(hex).map(channel => {
        const srgb = channel / 255;
        return srgb <= .04045 ? srgb / 12.92 : ((srgb + .055) / 1.055) ** 2.4;
    });
    const l = Math.cbrt(.4122214708*r + .5363325363*g + .0514459929*b);
    const m = Math.cbrt(.2119034982*r + .6806995451*g + .1073969566*b);
    const s = Math.cbrt(.0883024619*r + .2817188376*g + .6299787005*b);
    return [
        .2104542553*l + .7936177850*m - .0040720468*s,
        1.9779984951*l - 2.4285922050*m + .4505937099*s,
        .0259040371*l + .7827717662*m - .8086757660*s
    ];
}

function walkLotusTrail(n, origin, rank, seed, blocked, collisions, board, colors) {
    const originRow = Math.floor(origin / n), originCol = origin % n;
    const path = [origin], visited = new Set(path);
    const targets = [], weights = [];
    let index = origin, distance = 0;
    for (let step = 1; step < LOTUS_TRAIL_LENGTH; step++) {
        const row = Math.floor(index / n), col = index % n;
        targets.length = 0;
        weights.length = 0;
        let totalWeight = 0;
        const nextColor = colors?.[(rank + step) % colors.length];
        for (const [dr, dc] of NEIGHBORS) {
            const nr = row + dr, nc = col + dc;
            if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;
            const target = nr * n + nc;
            if (visited.has(target) || blocked(target)) continue;
            const nextDistance = (nr - originRow) ** 2 + (nc - originCol) ** 2;
            // Prefer outward steps off the contact front, with room to turn.
            let weight = (nextDistance > distance ? 3 : 1) * (collisions[target] ? 1 : 2);
            if (nextColor) {
                const currentColor = colors[norm(board[target].k,colors.length)];
                const difference = (currentColor[0]-nextColor[0]) ** 2 +
                    (currentColor[1]-nextColor[1]) ** 2 + (currentColor[2]-nextColor[2]) ** 2;
                // A close color can raise the existing spatial weight by at most 25%.
                weight *= 1 + .25 * Math.max(0, 1 - difference / .0625);
            }
            totalWeight += weight;
            targets.push(target);
            weights.push(totalWeight);
        }
        if (!totalWeight) break;
        const random = pulseRoll(seed, index, step);
        const roll = colors ? random / 0x100000000 * totalWeight : random % totalWeight;
        index = targets[weights.findIndex(weight => roll < weight)];
        distance = (Math.floor(index / n) - originRow) ** 2 + (index % n - originCol) ** 2;
        visited.add(index);
        path.push(index);
    }
    return path;
}

function paintLotusTrails(n, board, palette, collisionRanks, collisions, resolved, state, setColor, version = LOTUS_TRAIL_VERSION) {
    const length = palette.length;
    let colors = version === 1 ? null : undefined;
    const occupied = new Set(collisionRanks.keys());
    const blocked = index => board[index].isGold || occupied.has(index) || resolved.has(index);
    for (const [origin, rank] of collisionRanks) {
        // Sample resolved collision cells independently of the trail's route.
        if (version >= 3 && pulseRoll(state.emissionSeed ^ 0xbb67ae85, origin, state.frame) >= LOTUS_TRAIL_CHANCE * 0x100000000) continue;
        if (colors === undefined) colors = palette.map(toOklab);
        const seed = pulseRoll(state.emissionSeed ^ 0x510e527f, origin, state.frame);
        let path = walkLotusTrail(n, origin, rank, seed, blocked, collisions, board, colors);
        // Try other bends if the first path gets boxed in by a boundary or itself.
        for (let attempt = 1; attempt <= 3 && path.length > 1 && path.length < LOTUS_TRAIL_LENGTH; attempt++) {
            const candidate = walkLotusTrail(n, origin, rank, pulseRoll(seed, origin, attempt), blocked, collisions, board, colors);
            if (candidate.length > path.length) path = candidate;
        }
        for (let step = 1; step < path.length; step++) {
            occupied.add(path[step]);
            setColor(path[step], (rank + step) % length);
        }
    }
}

function jitteredEmissionDue(index, frame, framePhase, phase, interval, seed) {
    // Find the nominal opportunity at this frame or one frame away, wrapping
    // across intervals. Hash the cell and the nominal cycle, not the live frame.
    let distance = framePhase - phase;
    if (distance === interval - 1) distance = -1;
    else if (distance === 1 - interval) distance = 1;
    const nominal = frame - distance;
    if (distance < -1 || distance > 1 || nominal < 0) return false;
    const cycle = Math.floor(nominal / interval);
    const roll = pulseRoll(seed, index, cycle) % 100;
    const shift = roll < 5 ? -1 : roll < 10 ? 1 : 0;
    return distance === shift || (nominal === 0 && frame === 0 && shift === -1);
}

export function createPulseState(n, emissionSeed) {
    if (!integer(n,1,327)) throw Error('Invalid pulse board size');
    if (emissionSeed !== undefined && !integer(emissionSeed, 0, 0xffffffff)) throw Error('Invalid pulse emission seed');
    return {version:2,n,frame:0,offset:0,front:[],cooldown:Array(n*n).fill(0),sparks:[],
        ...(emissionSeed === undefined ? {} : {emissionSeed})};
}

export function restorePulseState(value) {
    if (!value || ![1,2].includes(value.version)) throw Error('Invalid pulse runtime');
    const state = createPulseState(value.n, value.emissionSeed), count = value.n * value.n;
    if (!integer(value.frame,0,Math.floor(Number.MAX_SAFE_INTEGER / count)-1) || !integer(value.offset,0,263) ||
        !Array.isArray(value.cooldown) || value.cooldown.length !== count || value.cooldown.some(v=>!integer(v,0,REFRACTORY)) ||
        !Array.isArray(value.front) || value.front.length > count || !Array.isArray(value.sparks) || value.sparks.length > count) throw Error('Invalid pulse runtime');
    const {emissionCooldowns} = value;
    if (emissionCooldowns !== undefined && (!Array.isArray(emissionCooldowns) ||
        emissionCooldowns.length !== count || emissionCooldowns.some(v=>!integer(v,0,PULSE_MAX_EMISSION_COOLDOWN)))) {
        throw Error('Invalid Pulse Sparks emission cooldowns');
    }
    const seen = new Set();
    for (const wave of value.front) {
        if (!Array.isArray(wave) || ![3,4].includes(wave.length) || !integer(wave[0],0,count-1) || !integer(wave[1],0,Number.MAX_SAFE_INTEGER) || !integer(wave[2],1,PULSE_LIFETIME) ||
            (wave.length===4&&(!integer(wave[3],1,6)||wave[3]===5)) || seen.has(wave[0])) throw Error('Invalid pulse wave');
        seen.add(wave[0]);
    }
    const {collisionPairs} = value;
    if (collisionPairs !== undefined) {
        if (!Array.isArray(collisionPairs)) throw Error('Invalid Pulse Sparks collision pairs');
        const activeOrigins = new Set(value.front.map(wave=>wave[1]));
        const pairs = new Set();
        for (const pair of collisionPairs) {
            if (!Array.isArray(pair) || pair.length !== 2 || pair[0] >= pair[1] ||
                !activeOrigins.has(pair[0]) || !activeOrigins.has(pair[1]) || pairs.has(pairKey(...pair))) {
                throw Error('Invalid Pulse Sparks collision pair');
            }
            pairs.add(pairKey(...pair));
        }
    }
    seen.clear();
    for (const spark of value.sparks) {
        if (!spark || !integer(spark.index,0,count-1) || !integer(spark.rank,0,263) || typeof spark.base !== 'string' || spark.base.length > 64 || typeof spark.flash !== 'string' || spark.flash.length > 64 || seen.has(spark.index)) throw Error('Invalid pulse spark');
        seen.add(spark.index);
    }
    return {...state,frame:value.frame,offset:value.offset,front:value.front.map(w=>w.length===3?[...w,3]:w.slice()),cooldown:value.cooldown.slice(),sparks:value.sparks.map(s=>({...s})),
        ...(emissionCooldowns === undefined ? {} : {emissionCooldowns:emissionCooldowns.slice()}),
        ...(collisionPairs?.length ? {collisionPairs:collisionPairs.map(pair=>pair.slice())} : {})};
}

const pairKey = (first, second) => `${first}:${second}`;

function firstContactImpacts(n, contactsByCell, previousPairs, rules) {
    const seen = new Set(previousPairs.map(pair=>pairKey(...pair)));
    const meetings = new Map();
    for (const [index, origins] of contactsByCell) {
        const sources = [...origins].sort(([left], [right]) => left - right);
        const row = Math.floor(index / n), col = index % n;
        for (let i = 0; i < sources.length; i++) {
            const [first, firstType] = sources[i];
            for (let j = i + 1; j < sources.length; j++) {
                const [second, secondType] = sources[j];
                const key = pairKey(first, second);
                if (seen.has(key)) continue;
                let meeting = meetings.get(key);
                if (!meeting) {
                    meeting = {pair:[first,second], step:pulseCollisionAdvance(firstType,secondType,rules),
                        priority:collisionPriority(firstType,secondType), cells:[], rowSum:0, colSum:0};
                    meetings.set(key, meeting);
                }
                meeting.cells.push(index);
                meeting.rowSum += row;
                meeting.colSum += col;
            }
        }
    }
    const impacts = new Map();
    const pairs = [...previousPairs];
    for (const meeting of meetings.values()) {
        const {cells, rowSum, colSum} = meeting;
        let nearest = cells[0], bestDistance = Infinity;
        for (const index of cells) {
            const dr = Math.floor(index / n) * cells.length - rowSum;
            const dc = (index % n) * cells.length - colSum;
            const distance = dr * dr + dc * dc;
            if (distance < bestDistance || (distance === bestDistance && index < nearest)) {
                nearest = index;
                bestDistance = distance;
            }
        }
        const existing = impacts.get(nearest);
        if (!existing || (rules.collisionPolicy === 'legacy' ? meeting.step > existing.step : meeting.priority > existing.priority)) {
            impacts.set(nearest, {step:meeting.step, priority:meeting.priority});
        }
        pairs.push(meeting.pair);
    }
    return {impacts,pairs};
}

function recoverColors(n, board, length, previousCooldown, cooldown, setColor) {
    const neighborRanks = [], moves = [];
    for (let index = 0; index < board.length; index++) {
        // A tile gets one opportunity when its wave refractory period ends.
        // A fresh arrival or emission restarts that period.
        if (previousCooldown[index] !== 1 || cooldown[index] !== 0 || board[index].isGold) continue;
        const row = Math.floor(index / n), col = index % n;
        neighborRanks.length = 0;
        for (const [dr, dc] of SIDE_NEIGHBORS) {
            const nr = row + dr, nc = col + dc;
            if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;
            const neighbor = board[nr * n + nc];
            if (!neighbor.isGold) neighborRanks.push(norm(neighbor.k, length));
        }
        if (neighborRanks.length < 3) continue;
        neighborRanks.sort((a, b) => a - b);
        const lowerSpan = neighborRanks[2] - neighborRanks[0];
        const upperSpan = neighborRanks.length === 4 ? neighborRanks[3] - neighborRanks[1] : Infinity;
        if (Math.min(lowerSpan, upperSpan) > RECOVERY_RANK_SPAN) continue;
        const target = neighborRanks[lowerSpan <= upperSpan ? 1 : 2];
        const rank = norm(board[index].k, length);
        if (target !== rank) moves.push([index, rank + Math.sign(target - rank)]);
    }
    // Read every neighborhood before applying any recovery moves.
    for (const [index, rank] of moves) setColor(index, rank);
}

export function runPulseSparksGeneration(n, board, palette, previous, options=DEFAULT_PULSE_RULES) {
    const rules = validatePulseRules(options);
    const state = previous?.n === n ? previous : createPulseState(n);
    if (pulseUsesSeed(rules) && !integer(state.emissionSeed, 0, 0xffffffff)) throw Error('Missing Pulse Sparks seed');
    const length = palette.length;
    if (!length) return {board,state};
    const count = board.length, resolved = new Set();
    const cooldown = state.cooldown.map(value=>Math.max(0,value-1));
    const setColor = (index, rank) => { board[index].k = rank; board[index].v = rank; board[index].prevK = null; };
    // Finish pending transitions from an earlier experimental checkpoint.
    // New collisions advance immediately and never create pending flashes.
    for (const spark of state.sparks) {
        const tile = board[spark.index];
        if (tile.isGold || palette[norm(tile.k,length)] !== spark.flash) continue;
        const currentRank = palette.indexOf(spark.base);
        setColor(spark.index, ((currentRank < 0 ? spark.rank : currentRank) + 1) % length);
        resolved.add(spark.index); cooldown[spark.index] = REFRACTORY;
    }
    const ordinals = pulseTypes(length,rules.sourceMode), present = new Set();
    for (const tile of board) if (!tile.isGold) present.add(norm(tile.k,length));
    let offset = rules.offsetMode==='off'?0:norm(state.offset,length);
    if(rules.offsetMode==='return'&&[...present].some(rank=>ordinals[rank+1]))offset=0;
    // Shift only when no currently present rank can emit; retain the shift.
    if (present.size && rules.offsetMode!=='off') for (let attempt=0; attempt<length; attempt++) {
        if ([...present].some(rank=>ordinals[norm(rank-offset,length)+1])) break;
        offset = (offset + 1) % length;
    }
    const incoming = new Float64Array(count).fill(-1), life = new Uint8Array(count), collision = new Uint8Array(count);
    const owners = new Float64Array(count).fill(-1), ownerTypes=new Uint8Array(count), incomingTypes=new Uint8Array(count);
    const contactsByCell = rules.singlePointCollisions ? new Map() : null;
    const typeOrigins = contactsByCell ? null : Array.from({length:3},()=>new Float64Array(count).fill(-1));
    const doubles = contactsByCell ? null : new Uint8Array(count);
    const register=(index,origin,type)=>{
        const bucket=typeOrigins[type-1] ??= new Float64Array(count).fill(-1);
        if(bucket[index]<0)bucket[index]=origin;
        else if(bucket[index]!==origin)doubles[index]|=1<<(type-1);
    };
    for (const [index,origin,,type=3] of state.front) if (!board[index].isGold) {owners[index]=origin;ownerTypes[index]=type;}
    for (const [index,origin,remaining,type=3] of state.front) {
        if (board[index].isGold || remaining <= 1) continue;
        const row = Math.floor(index/n), col = index%n;
        for (const [dr,dc] of NEIGHBORS) {
            const nr=row+dr, nc=col+dc;
            if(nr<0||nr>=n||nc<0||nc>=n)continue;
            const target=nr*n+nc;
            if(board[target].isGold||(cooldown[target]&&owners[target]<0)||resolved.has(target))continue;
            if (owners[target] >= 0) {
                if (typeOrigins) register(target,owners[target],ownerTypes[target]);
                if (owners[target] !== origin) collision[target] = 1;
            }
            if (typeOrigins) register(target,origin,type);
            if(incoming[target] < 0){incoming[target]=origin;incomingTypes[target]=type;}
            else if(incoming[target] !== origin)collision[target]=1;
            if (contactsByCell && collision[target]) {
                let contacts = contactsByCell.get(target);
                if (!contacts) {
                    contacts = new Map([[incoming[target],incomingTypes[target]]]);
                    if (owners[target] >= 0) contacts.set(owners[target],ownerTypes[target]);
                    contactsByCell.set(target,contacts);
                }
                contacts.set(origin,type);
            }
            life[target]=Math.max(life[target],remaining-1);
        }
    }
    const pointCollisions = contactsByCell && firstContactImpacts(n, contactsByCell, state.collisionPairs ?? [], rules);
    const front=[], sparks=[];
    const collisionRanks = rules.collisionSpread || rules.fibonacciImpact ? new Map() : null;
    for(let index=0;index<count;index++) {
        if(incoming[index]<0)continue;
        cooldown[index]=REFRACTORY;
        if(collision[index]) {
            const rank=norm(board[index].k,length);
            const point = pointCollisions?.impacts.get(index);
            if (pointCollisions && !point) continue;
            let advance = point?.step, priority = 0;
            for(let first=1;!point && first<=typeOrigins.length;first++)for(let second=first;second<=typeOrigins.length;second++) {
                if((typeOrigins[first-1]?.[index]??-1)<0||(typeOrigins[second-1]?.[index]??-1)<0||(first===second&&!(doubles[index]&(1<<(first-1)))))continue;
                const step=pulseCollisionAdvance(first,second,rules);
                if(rules.collisionPolicy==='legacy')advance=advance===undefined?step:Math.max(advance,step);
                else {const candidate=collisionPriority(first,second);if(candidate>priority){advance=step;priority=candidate;}}
            }
            const nextRank = norm(rank+(advance??0),length);
            setColor(index,nextRank);
            collisionRanks?.set(index,nextRank);
        } else front.push([index,incoming[index],life[index],incomingTypes[index]]);
    }
    if (rules.collisionSpread && collisionRanks.size) {
        const influences = new Map();
        const mode = rules.collisionNeighborMode;
        const offsets = mode === 'orthogonal' ? SIDE_NEIGHBORS : mode === 'diagonal' ? DIAGONAL_NEIGHBORS : NEIGHBORS;
        const candidates = SINGLE_NEIGHBOR_MODES.includes(mode) ? [] : null;
        function eligibleDifference(target, rank) {
            if (board[target].isGold || collision[target] || resolved.has(target)) return 0;
            return rank - norm(board[target].k,length);
        }
        function addInfluence(target, difference) {
            if (!difference) return;
            const direction = difference > 0 ? 1 : 2;
            influences.set(target,(influences.get(target) ?? 0) | direction);
        }

        for (const [index, rank] of collisionRanks) {
            const row = Math.floor(index/n), col = index%n;
            let farthest = 0;
            if (candidates) candidates.length = 0;
            for (const [dr,dc] of offsets) {
                const nr = row+dr, nc = col+dc;
                if (nr<0 || nr>=n || nc<0 || nc>=n) continue;
                const target = nr*n+nc;
                if (mode === 'random') {
                    candidates.push(target);
                    continue;
                }
                const difference = eligibleDifference(target,rank);
                if (!difference) continue;
                if (!candidates) {
                    addInfluence(target,difference);
                    continue;
                }
                if (mode === 'farthest') {
                    const distance = Math.abs(difference);
                    if (distance < farthest) continue;
                    if (distance > farthest) {
                        farthest = distance;
                        candidates.length = 0;
                    }
                }
                candidates.push(target);
            }
            if (candidates?.length) {
                // Keep neighbor selection independent of emission jitter.
                const roll = pulseRoll(state.emissionSeed ^ 0x6a09e667,index,state.frame);
                const target = candidates[roll % candidates.length];
                addInfluence(target,eligibleDifference(target,rank));
            }
        }
        // Resolve after collecting every collision, so order cannot change the result.
        for (const [index, directions] of influences) {
            if (directions === 3) continue;
            setColor(index,norm(board[index].k,length)+(directions === 1 ? 1 : -1));
        }
    }
    // Fixed spatial phases stagger emissions. At intervals shorter than three
    // generations, adjacent jitter windows would overlap, so use fixed phases.
    const interval = rules.emissionInterval;
    const framePhase = state.frame % interval;
    const useJitter = rules.emissionJitter && interval >= 3;
    // Extra cooldown only blocks emissions. The four-generation refractory
    // rules still govern incoming waves and collisions.
    let emissionCooldowns = state.emissionCooldowns?.map(value=>Math.max(0,value-1));
    let hasEmissionCooldowns = false;
    const candidates = rules.limitEmissions ? [] : null;
    function emit(index, type, rank) {
        front.push([index,state.frame*count+index,PULSE_LIFETIME,type]);
        cooldown[index] = REFRACTORY;
        if (rules.advanceOnEmission) setColor(index,(rank+1)%length);
        if (rules.emissionCooldown > REFRACTORY) {
            emissionCooldowns ??= Array(count).fill(0);
            emissionCooldowns[index] = rules.emissionCooldown;
            hasEmissionCooldowns = true;
        }
    }
    for(let index=0;index<count;index++) {
        if (emissionCooldowns?.[index]) {
            hasEmissionCooldowns = true;
            continue;
        }
        const phase = emissionPhase(index, interval);
        const due = useJitter ? jitteredEmissionDue(index, state.frame, framePhase, phase, interval, state.emissionSeed) : framePhase === phase;
        if (!due || board[index].isGold || cooldown[index]) continue;
        const rank = norm(board[index].k,length);
        const type = ordinals[norm(rank-offset,length)+1];
        if (!type) continue;
        if (candidates) candidates.push(index, type, rank);
        else emit(index, type, rank);
    }
    if (candidates?.length) {
        const chance = pulseEmissionLimitForPalette(rules.emissionLimit,length) / (candidates.length / 3);
        // Use a separate random stream so timing and neighbor choices stay independent.
        const seed = state.emissionSeed ^ 0x42b35e7a;
        const threshold = chance * 0x100000000;
        for (let i = 0; i < candidates.length; i += 3) {
            const index = candidates[i];
            if (chance >= 1 || pulseRoll(seed, index, state.frame) < threshold) {
                emit(index, candidates[i + 1], candidates[i + 2]);
            }
        }
    }
    if (rules.colorRecovery) recoverColors(n, board, length, state.cooldown, cooldown, setColor);
    if (rules.fibonacciImpact && collisionRanks.size) {
        paintLotusTrails(n, board, palette, collisionRanks, collision, resolved, state, setColor, rules.lotusTrailVersion);
    }
    let collisionPairs;
    if (pointCollisions?.pairs.length) {
        const activeOrigins = new Set(front.map(wave=>wave[1]));
        collisionPairs = pointCollisions.pairs.filter(([first,second])=>activeOrigins.has(first)&&activeOrigins.has(second));
    }
    return {board,state:{version:2,n,frame:state.frame+1,offset,front,cooldown,sparks,
        ...(collisionPairs?.length ? {collisionPairs} : {}),
        ...(hasEmissionCooldowns ? {emissionCooldowns} : {}),
        ...(state.emissionSeed === undefined ? {} : {emissionSeed:state.emissionSeed})}};
}

export function pulseSnapshotCycleIndex({ cycleVersion, cycleIndex, rules }) {
    if (cycleIndex !== undefined) {
        if (cycleVersion === 7 || cycleVersion === PULSE_CYCLE_VERSION) return cycleIndex;
        if (cycleVersion === 6) return VERSION_SIX_SLOT_ORDER.indexOf(cycleIndex);
        if ([3,4,5].includes(cycleVersion)) return VERSION_FIVE_SLOT_ORDER.indexOf(cycleIndex);
    }
    let preset = pulsePresetForRules(rules);
    if (cycleIndex !== undefined) {
        if (cycleVersion === 2) preset = PREVIOUS_PULSE_PRESET_CYCLE[cycleIndex];
        else if (preset !== LEGACY_PULSE_PRESET_CYCLE[cycleIndex]) return VERSION_FIVE_SLOT_ORDER.indexOf(cycleIndex);
    }
    const index = PULSE_PRESET_CYCLE.indexOf(preset === 'rendezvous' ? 'interactions' : preset);
    return index < 0 ? (cycleIndex === undefined ? 0 : VERSION_FIVE_SLOT_ORDER.indexOf(cycleIndex)) : index;
}

export function validatePulseSnapshot(value) {
    if(!value||value.pulseVersion!==1)throw Error('Invalid pulse snapshot');
    const cycle = value.cycleVersion === undefined ? LEGACY_PULSE_PRESET_CYCLE : PULSE_PRESET_CYCLE;
    if ((![undefined,2,3,4,5,6,7,PULSE_CYCLE_VERSION].includes(value.cycleVersion)) ||
        (value.cycleIndex !== undefined && !integer(value.cycleIndex, 0, cycle.length - 1))) {
        throw Error('Invalid Pulse Sparks cycle position');
    }
    const rules = validatePulseRules(value.rules === undefined
        ? {...DEFAULT_PULSE_RULES, ...LEGACY_PULSE_PRESETS.rendezvous[0]}
        : value.rules);
    if (rules.fibonacciImpact && rules.lotusTrailVersion === undefined) rules.lotusTrailVersion = 1;
    const state = restorePulseState(value.state);
    if (pulseUsesSeed(rules) && state.emissionSeed === undefined) throw Error('Missing Pulse Sparks seed');
    return {
        pulseVersion:1,
        rules,
        state,
        ...(value.cycleVersion === undefined ? {} : {cycleVersion:value.cycleVersion}),
        ...(value.cycleIndex === undefined ? {} : {cycleIndex:value.cycleIndex})
    };
}
