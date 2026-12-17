import { FORMER_INTERACTIONS_CONTROLS, FORMER_PULSE_CONTROL_DEFAULTS, INITIAL_PULSE_RULES, PULSE_MIN_EMISSION_COOLDOWN, PULSE_MAX_EMISSION_COOLDOWN,
    PULSE_NEIGHBOR_OPTIONS } from './simulations/pulse-sparks.js';

const SWITCHES = ['emissionJitter', 'collisionSpread', 'limitEmissions', 'advanceOnEmission', 'colorRecovery', 'singlePointCollisions'];
const KEYS = [...SWITCHES, 'emissionCooldown'];
const FORMER_STANDARD = Object.freeze({
    emissionJitter:true, collisionSpread:true, limitEmissions:false, advanceOnEmission:true,
    colorRecovery:true, singlePointCollisions:false, emissionCooldown:60, fibonacciImpact:false
});
const previousFirst = pulsePresetControls(FORMER_PULSE_CONTROL_DEFAULTS);
const formerSecond = {...previousFirst,collisionSpread:true,advanceOnEmission:true};
const currentSecond = {...previousFirst,fibonacciImpact:true};
const currentThird = {...formerSecond,colorRecovery:true,singlePointCollisions:false};

export function pulsePresetControls(rules) {
    return {...Object.fromEntries(KEYS.map(key => [key, rules[key]])),fibonacciImpact:rules.fibonacciImpact ?? false};
}

function formerSlots(version) {
    const standard = FORMER_STANDARD;
    if (version === 5) return [
        {...pulsePresetControls(FORMER_INTERACTIONS_CONTROLS),collisionNeighborMode:'all'},formerSecond,null
    ];
    if (version === 4) return [previousFirst,formerSecond,currentThird];
    if (version === 3) return [previousFirst,{...previousFirst,collisionSpread:true},currentThird];
    if (version === 2) return [
        {...standard,colorRecovery:false,singlePointCollisions:true,emissionCooldown:4},
        {...previousFirst,emissionCooldown:4},
        {...standard,limitEmissions:true}
    ];
    return [
        standard,
        {...standard,singlePointCollisions:true,emissionCooldown:40},
        {...standard,collisionSpread:false,limitEmissions:true,singlePointCollisions:true}
    ];
}

function sameControls(current, expected) {
    return Object.keys(expected).every(key=>current[key]===expected[key]);
}

export function createPulseControlPresets(rules = INITIAL_PULSE_RULES) {
    const standard = pulsePresetControls(INITIAL_PULSE_RULES);
    const current = pulsePresetControls(rules);
    const index = sameControls(current,standard)||sameControls(current,FORMER_STANDARD) ? 0 : null;
    return {version:7,index,slots:[
        {...standard,collisionNeighborMode:INITIAL_PULSE_RULES.collisionNeighborMode},
        {...currentSecond},
        {...currentThird},
        {...currentSecond,limitEmissions:true,emissionLimit:20,collisionSpread:true,advanceOnEmission:true}
    ]};
}

export function validatePulseControlPresets(value) {
    const {version,index,slots} = value ?? {};
    if (![undefined,2,3,4,5,6,7].includes(version) || !Array.isArray(slots) || slots.length !== (version===7 ? 4 : 3) ||
        (index !== null && (!Number.isInteger(index) || index < 0 || index >= slots.length))) {
        throw Error('Invalid Pulse Sparks control presets');
    }
    const defaults = createPulseControlPresets();
    const priorDefaults = [6,7].includes(version) ? null : formerSlots(version);
    const normalized = slots.map((slot, position) => {
        if (!slot || SWITCHES.some(key => typeof slot[key] !== 'boolean') ||
            (Object.hasOwn(slot,'fibonacciImpact') && typeof slot.fibonacciImpact !== 'boolean') ||
            !Number.isInteger(slot.emissionCooldown) || slot.emissionCooldown < PULSE_MIN_EMISSION_COOLDOWN ||
            slot.emissionCooldown > PULSE_MAX_EMISSION_COOLDOWN || Object.keys(slot).some(key=>
                key!=='fibonacciImpact' && !KEYS.includes(key) &&
                !(position===0 && key==='collisionNeighborMode' && PULSE_NEIGHBOR_OPTIONS.includes(slot[key])) &&
                !(position===3 && key==='emissionLimit' && (slot[key]===null || Number.isSafeInteger(slot[key]) && slot[key]>0)))) {
            throw Error('Invalid Pulse Sparks control preset');
        }
        const controls = pulsePresetControls(slot);
        if (position === 0) controls.collisionNeighborMode = slot.collisionNeighborMode ?? INITIAL_PULSE_RULES.collisionNeighborMode;
        if (position === 3) controls.emissionLimit = Object.hasOwn(slot,'emissionLimit') ? slot.emissionLimit : defaults.slots[3].emissionLimit;
        const prior = priorDefaults?.[position];
        if (prior && sameControls(controls,prior)) return defaults.slots[position];
        return controls;
    });
    if (normalized.length === 3) normalized.push(defaults.slots[3]);
    return {version:defaults.version,index,slots:normalized};
}
