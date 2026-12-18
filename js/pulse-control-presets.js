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
const formerLotus = {...previousFirst,fibonacciImpact:true};
const formerFirst = {...previousFirst,advanceOnEmission:true,colorRecovery:true};
const formerThird = {...formerSecond,colorRecovery:true,singlePointCollisions:false};
const formerFourth = {...formerLotus,limitEmissions:true,emissionLimit:20,collisionSpread:true,advanceOnEmission:true};
const PULSE_CONTROL_PRESET_VERSION = 10;

export function pulsePresetControls(rules) {
    return {...Object.fromEntries(KEYS.map(key => [key, rules[key]])),fibonacciImpact:rules.fibonacciImpact ?? false};
}

function formerSlots(version) {
    const standard = FORMER_STANDARD;
    if (version === 9) return [null,null,formerFirst,formerFourth];
    if (version === 8) return [null,formerLotus,formerFirst,formerFourth];
    if (version === 6 || version === 7) return [{...formerFirst,collisionNeighborMode:'all'},formerLotus,formerThird,formerFourth];
    if (version === 5) return [
        {...pulsePresetControls(FORMER_INTERACTIONS_CONTROLS),collisionNeighborMode:'all'},formerSecond,formerThird
    ];
    if (version === 4) return [previousFirst,formerSecond,formerThird];
    if (version === 3) return [previousFirst,{...previousFirst,collisionSpread:true},formerThird];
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
    const index = sameControls(current,standard) ? 0 : null;
    return {version:PULSE_CONTROL_PRESET_VERSION,index,slots:[
        {...standard,collisionNeighborMode:INITIAL_PULSE_RULES.collisionNeighborMode},
        {...previousFirst,advanceOnEmission:true},
        {...formerFirst,collisionSpread:true,limitEmissions:true,emissionLimit:50},
        {...formerFirst}
    ]};
}

export function validatePulseControlPresets(value) {
    const {version,index,slots} = value ?? {};
    if (![undefined,2,3,4,5,6,7,8,9,PULSE_CONTROL_PRESET_VERSION].includes(version) || !Array.isArray(slots) ||
        slots.length !== ([7,8,9,PULSE_CONTROL_PRESET_VERSION].includes(version) ? 4 : 3) ||
        (index !== null && (!Number.isInteger(index) || index < 0 || index >= slots.length))) {
        throw Error('Invalid Pulse Sparks control presets');
    }
    const defaults = createPulseControlPresets();
    const priorDefaults = version === PULSE_CONTROL_PRESET_VERSION ? null : formerSlots(version);
    const normalized = slots.map((slot, position) => {
        if (!slot || SWITCHES.some(key => typeof slot[key] !== 'boolean') ||
            (Object.hasOwn(slot,'fibonacciImpact') && typeof slot.fibonacciImpact !== 'boolean') ||
            !Number.isInteger(slot.emissionCooldown) || slot.emissionCooldown < PULSE_MIN_EMISSION_COOLDOWN ||
            slot.emissionCooldown > PULSE_MAX_EMISSION_COOLDOWN || Object.keys(slot).some(key=>
                key!=='fibonacciImpact' && !KEYS.includes(key) &&
                !(position===0 && key==='collisionNeighborMode' && PULSE_NEIGHBOR_OPTIONS.includes(slot[key])) &&
                !([2,3].includes(position) && key==='emissionLimit' && (slot[key]===null || Number.isSafeInteger(slot[key]) && slot[key]>0)))) {
            throw Error('Invalid Pulse Sparks control preset');
        }
        const controls = pulsePresetControls(slot);
        if (position === 0) controls.collisionNeighborMode = slot.collisionNeighborMode ?? INITIAL_PULSE_RULES.collisionNeighborMode;
        if (position === 2 || position === 3) {
            if (Object.hasOwn(slot,'emissionLimit')) controls.emissionLimit = slot.emissionLimit;
            else if (position === 2) controls.emissionLimit = defaults.slots[position].emissionLimit;
            else if (priorDefaults) controls.emissionLimit = formerFourth.emissionLimit;
        }
        const prior = priorDefaults?.[position];
        if (prior && sameControls(controls,prior)) return defaults.slots[position];
        return controls;
    });
    if (normalized.length === 3) normalized.push(defaults.slots[3]);
    return {version:defaults.version,index,slots:normalized};
}
