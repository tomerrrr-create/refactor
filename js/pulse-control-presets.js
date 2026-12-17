import { INITIAL_PULSE_RULES, PULSE_MIN_EMISSION_COOLDOWN, PULSE_MAX_EMISSION_COOLDOWN } from './simulations/pulse-sparks.js';

const SWITCHES = ['emissionJitter', 'collisionSpread', 'limitEmissions', 'advanceOnEmission', 'colorRecovery', 'singlePointCollisions'];
const KEYS = [...SWITCHES, 'emissionCooldown'];
const FORMER_STANDARD = Object.freeze({
    emissionJitter:true, collisionSpread:true, limitEmissions:false, advanceOnEmission:true,
    colorRecovery:true, singlePointCollisions:false, emissionCooldown:60, fibonacciImpact:false
});

export function pulsePresetControls(rules) {
    return {...Object.fromEntries(KEYS.map(key => [key, rules[key]])),fibonacciImpact:rules.fibonacciImpact ?? false};
}

function formerSlots(version) {
    const standard = FORMER_STANDARD;
    if (version === 3) {
        const first = pulsePresetControls(INITIAL_PULSE_RULES);
        return [
            first,
            {...first,collisionSpread:true},
            {...first,collisionSpread:true,advanceOnEmission:true,colorRecovery:true,singlePointCollisions:false}
        ];
    }
    if (version === 2) return [
        {...standard,colorRecovery:false,singlePointCollisions:true,emissionCooldown:4},
        {...pulsePresetControls(INITIAL_PULSE_RULES),emissionCooldown:4},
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
    return {version:4,index,slots:[
        standard,
        {...standard,collisionSpread:true,advanceOnEmission:true},
        {...standard,collisionSpread:true,advanceOnEmission:true,colorRecovery:true,singlePointCollisions:false}
    ]};
}

export function validatePulseControlPresets(value) {
    const {version,index,slots} = value ?? {};
    if (![undefined,2,3,4].includes(version) || !Array.isArray(slots) || slots.length !== 3 ||
        (index !== null && (!Number.isInteger(index) || index < 0 || index >= slots.length))) {
        throw Error('Invalid Pulse Sparks control presets');
    }
    const defaults = createPulseControlPresets();
    const priorDefaults = version === defaults.version ? null : formerSlots(version);
    return {version:defaults.version,index,slots:slots.map((slot, position) => {
        if (!slot || SWITCHES.some(key => typeof slot[key] !== 'boolean') ||
            (Object.hasOwn(slot,'fibonacciImpact') && typeof slot.fibonacciImpact !== 'boolean') ||
            !Number.isInteger(slot.emissionCooldown) || slot.emissionCooldown < PULSE_MIN_EMISSION_COOLDOWN ||
            slot.emissionCooldown > PULSE_MAX_EMISSION_COOLDOWN || Object.keys(slot).some(key=>key!=='fibonacciImpact'&&!KEYS.includes(key))) {
            throw Error('Invalid Pulse Sparks control preset');
        }
        const controls = pulsePresetControls(slot);
        if (priorDefaults && sameControls(controls,priorDefaults[position])) return defaults.slots[position];
        return controls;
    })};
}
