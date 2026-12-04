export const TREE_CRACKS_ICON_PATH = 'M18 38C20 31 20 25 21 19M26 38C24 31 24 25 23 19M22 24 12 15 7 14M22 20 31 11 37 9M13 16 12 8M30 12 29 5M22 20 21 7M10 12 6 7';
export const CRYSTAL_PATHS_ICON_PATH = 'M22 37V8M22 20 12 10M22 28 34 16M22 33 11 26M22 12 29 6';

// Shared file metadata: Contours uses palette endpoints; Cracks always uses brush.
export const CONTOUR_LINE_COLORS = Object.freeze(['darkest','lightest','brush']);
export const DEFAULT_CRACKS_MATERIAL = Object.freeze({ enabled: false, strength: 0 });
export function validateCracksMaterial(value = DEFAULT_CRACKS_MATERIAL) {
    if (!value || typeof value !== 'object' || Array.isArray(value) ||
        Object.keys(value).some(key => !['enabled','strength'].includes(key)) ||
        typeof value.enabled !== 'boolean' || !Number.isInteger(value.strength) || value.strength<0 || value.strength>100) {
        throw new Error('Invalid cracks material settings');
    }
    return { enabled:value.enabled, strength:value.strength };
}

export function validateCracksArea(value = 'all') {
    if (!['all','dead','tree'].includes(value)) throw new Error('Invalid cracks growth area');
    return value;
}

export const DEFAULT_CRACKS_GROWTH = Object.freeze({ branchChance:65, branchInterval:11, curvature:100 });
export function validateCracksGrowth(value = DEFAULT_CRACKS_GROWTH) {
    if (!value || typeof value !== 'object' || Array.isArray(value) ||
        Object.keys(value).some(key => !['branchChance','branchInterval','curvature','area'].includes(key)) ||
        !Number.isInteger(value.branchChance) || value.branchChance<0 || value.branchChance>100 ||
        !Number.isInteger(value.branchInterval) || value.branchInterval<1 || value.branchInterval>40 ||
        !Number.isInteger(value.curvature) || value.curvature<0 || value.curvature>200) throw new Error('Invalid cracks growth settings');
    const area=validateCracksArea(value.area);
    return { branchChance:value.branchChance, branchInterval:value.branchInterval, curvature:value.curvature, ...(area!=='all'?{area}: {}) };
}

export const CRACKS_GROWTH_PRESETS = Object.freeze([
    Object.freeze({id:'first-whisper',key:'cracks_preset_first_whisper',values:DEFAULT_CRACKS_GROWTH}),
    Object.freeze({id:'quiet-flow',key:'cracks_preset_quiet_flow',values:Object.freeze({branchChance:40,branchInterval:22,curvature:100})}),
    Object.freeze({id:'crystal-paths',key:'cracks_preset_crystal_paths',values:Object.freeze({branchChance:40,branchInterval:22,curvature:0})}),
    Object.freeze({id:'fibonacci-bloom',key:'cracks_preset_fibonacci_bloom',values:Object.freeze({branchChance:55,branchInterval:8,curvature:130})}),
    Object.freeze({id:'parsley',key:'cracks_preset_parsley',values:Object.freeze({branchChance:90,branchInterval:3,curvature:140})})
]);
export function getCracksPresetId(value) {
    const growth=validateCracksGrowth(value);
    return CRACKS_GROWTH_PRESETS.find(p=>Object.keys(DEFAULT_CRACKS_GROWTH).every(key=>p.values[key]===growth[key]))?.id ?? null;
}

// Opening default is separate from legacy recipe growth constants.
export const INITIAL_CRACKS_GROWTH = CRACKS_GROWTH_PRESETS.find(p=>p.id==='fibonacci-bloom').values;
export function validateCracksBrush(value = {color:null,rainbow:false}) {
    if(!value || typeof value!=='object' || Array.isArray(value) || Object.keys(value).some(k=>!['color','rainbow'].includes(k)) ||
       typeof value.rainbow!=='boolean' || !(value.color===null || typeof value.color==='string' && /^#[0-9a-f]{6}$/i.test(value.color))) throw new Error('Invalid cracks brush source');
    return {color:value.color,rainbow:value.rainbow};
}
