import { INITIAL_PULSE_RULES, PULSE_MIN_EMISSION_COOLDOWN, PULSE_MAX_EMISSION_COOLDOWN } from './simulations/pulse-sparks.js';

const SWITCHES = ['emissionJitter', 'collisionSpread', 'limitEmissions', 'advanceOnEmission', 'colorRecovery', 'singlePointCollisions'];
const KEYS = [...SWITCHES, 'emissionCooldown'];

export function pulsePresetControls(rules) {
    return Object.fromEntries(KEYS.map(key => [key, rules[key]]));
}

export function createPulseControlPresets() {
    const standard = pulsePresetControls(INITIAL_PULSE_RULES);
    return {index:null,slots:[
        standard,
        {...standard,singlePointCollisions:true,emissionCooldown:40},
        {...standard,collisionSpread:false,limitEmissions:true,singlePointCollisions:true}
    ]};
}

export function validatePulseControlPresets(value) {
    const {index,slots} = value ?? {};
    if (!Array.isArray(slots) || slots.length !== 3 ||
        (index !== null && (!Number.isInteger(index) || index < 0 || index >= slots.length))) {
        throw Error('Invalid Pulse Sparks control presets');
    }
    return {index,slots:slots.map(slot => {
        if (!slot || SWITCHES.some(key => typeof slot[key] !== 'boolean') ||
            !Number.isInteger(slot.emissionCooldown) || slot.emissionCooldown < PULSE_MIN_EMISSION_COOLDOWN ||
            slot.emissionCooldown > PULSE_MAX_EMISSION_COOLDOWN || Object.keys(slot).some(key=>!KEYS.includes(key))) {
            throw Error('Invalid Pulse Sparks control preset');
        }
        return pulsePresetControls(slot);
    })};
}
