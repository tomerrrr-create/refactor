import { PULSE_MIN_EMISSION_COOLDOWN, PULSE_MAX_EMISSION_COOLDOWN } from './simulations/pulse-sparks.js';

const SWITCHES = ['emissionJitter', 'collisionSpread', 'limitEmissions', 'advanceOnEmission', 'colorRecovery', 'singlePointCollisions'];
const KEYS = [...SWITCHES, 'emissionCooldown'];
const FORMER_STANDARD = Object.freeze({
    emissionJitter:true, collisionSpread:true, limitEmissions:false, advanceOnEmission:true,
    colorRecovery:true, singlePointCollisions:false, emissionCooldown:60, fibonacciImpact:false
});

export function pulsePresetControls(rules) {
    return {...Object.fromEntries(KEYS.map(key => [key, rules[key]])),fibonacciImpact:rules.fibonacciImpact ?? false};
}

function formerSlots() {
    const standard = FORMER_STANDARD;
    return [
        standard,
        {...standard,singlePointCollisions:true,emissionCooldown:40},
        {...standard,collisionSpread:false,limitEmissions:true,singlePointCollisions:true}
    ];
}

export function createPulseControlPresets() {
    const standard = FORMER_STANDARD;
    return {version:2,index:null,slots:[
        {...standard,colorRecovery:false,singlePointCollisions:true,emissionCooldown:4},
        {...standard,emissionJitter:false,collisionSpread:false,advanceOnEmission:false,colorRecovery:false,
            singlePointCollisions:true,emissionCooldown:4},
        {...standard,limitEmissions:true}
    ]};
}

export function validatePulseControlPresets(value) {
    const {version,index,slots} = value ?? {};
    if (![undefined,2].includes(version) || !Array.isArray(slots) || slots.length !== 3 ||
        (index !== null && (!Number.isInteger(index) || index < 0 || index >= slots.length))) {
        throw Error('Invalid Pulse Sparks control presets');
    }
    const priorDefaults = version === undefined ? formerSlots() : null;
    const defaults = createPulseControlPresets();
    return {version:defaults.version,index,slots:slots.map((slot, position) => {
        if (!slot || SWITCHES.some(key => typeof slot[key] !== 'boolean') ||
            (Object.hasOwn(slot,'fibonacciImpact') && typeof slot.fibonacciImpact !== 'boolean') ||
            !Number.isInteger(slot.emissionCooldown) || slot.emissionCooldown < PULSE_MIN_EMISSION_COOLDOWN ||
            slot.emissionCooldown > PULSE_MAX_EMISSION_COOLDOWN || Object.keys(slot).some(key=>key!=='fibonacciImpact'&&!KEYS.includes(key))) {
            throw Error('Invalid Pulse Sparks control preset');
        }
        const controls = pulsePresetControls(slot);
        if (priorDefaults && !controls.fibonacciImpact && KEYS.every(key=>controls[key]===priorDefaults[position][key])) return defaults.slots[position];
        return controls;
    })};
}
