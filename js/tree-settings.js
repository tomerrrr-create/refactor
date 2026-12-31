export const DEFAULT_TREE_RULES = Object.freeze({trunkWidth:4.5,lengthBudget:160,branchChance:55,branchInterval:8,curvature:130});
export const DEFAULT_TREE_LIVING_RULES = Object.freeze({...DEFAULT_TREE_RULES,renewal:50,thickening:35,bending:45,bendingDelay:240,mode:'living'});
export const DEFAULT_TREE_LEAF_DENSITY=35;
export const DEFAULT_TREE_LEAF_COLOR_VARIETY=0;
export const DEFAULT_TREE_SEASONS=Object.freeze({seasonsEnabled:false,seasonLength:1200});
export const DEFAULT_TREE_LUSH_RULES=Object.freeze({...DEFAULT_TREE_LIVING_RULES,mode:'living-g',renewal:55,bending:35,bendingDelay:360,leafDensity:90,leafColorVariety:100,leafSize:145,seasonsEnabled:true,seasonLength:1200,flowerDensity:70,fruitDensity:55});
export const TREE_MODES=Object.freeze(['living-h','living-f','living-g','classic','living-e','living-d','living-c','living','living-a']);
export const TREE_HUMAN_MODES=Object.freeze(['living-f','living-h','living-a']);
export const DEFAULT_TREE_CYCLE_MODE=TREE_HUMAN_MODES[0];
export const treeCycleModes=(showComparisons=false)=>showComparisons?TREE_HUMAN_MODES:TREE_HUMAN_MODES.slice(0,2);
export const isLivingTreeMode=mode=>['living-a','living','living-c','living-d','living-e','living-f','living-g','living-h'].includes(mode);
export const hasTreeFoliage=mode=>['living-e','living-f','living-g','living-h'].includes(mode);
export const treeLivingVersion=mode=>mode==='living-h'?15:mode==='living-g'?14:mode==='living-f'?13:mode==='living-e'?12:mode==='living-d'?7:mode==='living-a'?4:mode==='living-c'?6:5;
export const TREE_CONTROLS = Object.freeze([
    {key:'trunkWidth',label:'tree_trunk_width',min:.5,max:15,step:.5},
    {key:'lengthBudget',label:'tree_length_budget',min:30,max:400,step:10},
    {key:'branchChance',label:'cracks_branch_chance',min:0,max:100,step:1},
    {key:'branchInterval',label:'tree_branch_spacing',min:1,max:40,step:1},
    {key:'curvature',label:'cracks_curvature',min:0,max:200,step:1}
]);
export const TREE_LIVING_CONTROLS=Object.freeze([...TREE_CONTROLS,
    {key:'renewal',label:'tree_renewal',min:0,max:100,step:1},
    {key:'thickening',label:'tree_thickening',min:0,max:100,step:1},
    {key:'bendingDelay',label:'tree_bending_delay',min:0,max:2400,step:1,unit:'generations'},
    {key:'bending',label:'tree_bending',min:0,max:100,step:1}
]);
export const TREE_LEAF_CONTROLS=Object.freeze([{key:'leafDensity',label:'tree_leaf_density',min:0,max:100,step:1},{key:'leafColorVariety',label:'tree_leaf_color_variety',min:0,max:100,step:1}]);
export const TREE_SEASON_CONTROLS=Object.freeze([{key:'seasonsEnabled',label:'tree_seasons_enabled',type:'checkbox'},{key:'seasonLength',label:'tree_season_length',min:300,max:3000,step:100,unit:'generations'}]);
export const TREE_LUSH_CONTROLS=Object.freeze([{key:'leafSize',label:'tree_leaf_size',min:75,max:200,step:5},{key:'flowerDensity',label:'tree_flower_density',min:0,max:100,step:1},{key:'fruitDensity',label:'tree_fruit_density',min:0,max:100,step:1}]);
const TREE_AGING_CONTROL=Object.freeze({key:'agingEnabled',label:'tree_aging_enabled',type:'checkbox'});
export function defaultTreeRulesForMode(mode) {
    if (mode==='living-h') return {...DEFAULT_TREE_LUSH_RULES,mode,trunkWidth:4,agingEnabled:true};
    if (mode==='living-g') return {...DEFAULT_TREE_LUSH_RULES,mode};
    if (!isLivingTreeMode(mode)) return {...DEFAULT_TREE_RULES};
    const rules={...DEFAULT_TREE_LIVING_RULES,mode};
    if (hasTreeFoliage(mode)) Object.assign(rules,{leafDensity:DEFAULT_TREE_LEAF_DENSITY,leafColorVariety:DEFAULT_TREE_LEAF_COLOR_VARIETY,...DEFAULT_TREE_SEASONS});
    if (mode==='living-f') rules.trunkWidth=4;
    return rules;
}

const TREE_PRESET_OVERRIDES = {
    'living-f': {
        tall: {trunkWidth:2.5,lengthBudget:240,branchChance:24,branchInterval:18,curvature:42,
            renewal:25,thickening:18,bending:12,leafDensity:24},
        spreading: {trunkWidth:5,lengthBudget:200,branchChance:65,branchInterval:8,curvature:180,
            renewal:68,thickening:55,bending:28,leafDensity:55},
        twisted: {trunkWidth:3.5,lengthBudget:70,branchChance:52,branchInterval:8,curvature:195,
            renewal:20,thickening:25,bending:85,bendingDelay:60,leafDensity:28}
    },
    'living-h': {
        dense: {leafDensity:100,leafColorVariety:35,leafSize:190,flowerDensity:15,fruitDensity:12},
        airy: {trunkWidth:3,lengthBudget:190,branchChance:46,branchInterval:12,leafDensity:38,
            leafColorVariety:100,leafSize:85,flowerDensity:22,fruitDensity:12},
        orchard: {trunkWidth:4.5,lengthBudget:150,branchChance:65,branchInterval:7,leafDensity:58,
            leafColorVariety:45,leafSize:110,flowerDensity:100,fruitDensity:100}
    }
};

export function treePresetsForMode(mode) {
    const presets = TREE_PRESET_OVERRIDES[mode];
    if (!presets) return [];
    const defaults = defaultTreeRulesForMode(mode);
    return [{id:'default',rules:defaults}, ...Object.entries(presets).map(([id,overrides]) =>
        ({id,rules:{...defaults,...overrides}}))];
}
export const treeControlsForMode=mode=>['living-g','living-h'].includes(mode)?[...TREE_LIVING_CONTROLS,...TREE_LEAF_CONTROLS,...TREE_SEASON_CONTROLS,...TREE_LUSH_CONTROLS,...(mode==='living-h'?[TREE_AGING_CONTROL]:[])]:hasTreeFoliage(mode)?[...TREE_LIVING_CONTROLS,...TREE_LEAF_CONTROLS,...TREE_SEASON_CONTROLS]:isLivingTreeMode(mode)?TREE_LIVING_CONTROLS:TREE_CONTROLS;
export function validateTreeRules(value=DEFAULT_TREE_RULES){
    if(value&&typeof value==='object'&&Object.hasOwn(value,'centralLeader')&&typeof value.centralLeader==='boolean'){value={...value};delete value.centralLeader;}
    const living=isLivingTreeMode(value?.mode),controls=treeControlsForMode(value?.mode);
    if(!value||typeof value!=='object'||Array.isArray(value)||
       (value.mode!==undefined&&!TREE_MODES.includes(value.mode))||Object.keys(value).some(key=>key!=='mode'&&key!=='leafColorVersion'&&key!=='seasonTimingVersion'&&!controls.some(c=>c.key===key)))throw Error('Invalid Tree settings');
    const rules={...defaultTreeRulesForMode(value.mode),...value};
    // Missing flags in recorded rules keep legacy replay exact, independently of UI defaults.
    if(value.mode==='living-h'&&value.agingEnabled===undefined)rules.agingEnabled=false;
    if(value.leafColorVersion!==undefined&&(!hasTreeFoliage(value.mode)||value.leafColorVersion!==1))throw Error('Invalid Tree leaf color version');
    if(value.seasonTimingVersion!==undefined&&(!hasTreeFoliage(value.mode)||value.seasonTimingVersion!==1))throw Error('Invalid Tree season timing version');
    if(!living)delete rules.mode;
    for(const c of controls)if(c.type==='checkbox'?typeof rules[c.key]!=='boolean':!Number.isFinite(rules[c.key])||rules[c.key]<c.min||rules[c.key]>c.max||Math.abs(rules[c.key]/c.step-Math.round(rules[c.key]/c.step))>1e-8)throw Error('Invalid Tree setting: '+c.key);
    if(value.mode==='living-h'&&value.agingEnabled===undefined)delete rules.agingEnabled;
    return rules;
}
export function validateTreePreferences(value=DEFAULT_TREE_RULES){
    if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!['mode','living','lush','lushH','leafDensity','leafColorVariety','seasonsEnabled','seasonLength',...TREE_CONTROLS.map(c=>c.key)].includes(key))||(value.mode!==undefined&&!TREE_MODES.includes(value.mode)))throw Error('Invalid Tree preferences');
    const {living,lush,lushH,mode,leafDensity,leafColorVariety,seasonsEnabled,seasonLength,...classic}=value,result=validateTreeRules(classic);
    if(living!==undefined){if(!living||typeof living!=='object'||Array.isArray(living)||Object.hasOwn(living,'mode'))throw Error('Invalid living Tree preferences');const settings=validateTreeRules({...living,mode:'living'});delete settings.mode;result.living=settings;}
    if(lush!==undefined){if(!lush||typeof lush!=='object'||Array.isArray(lush)||Object.hasOwn(lush,'mode')||Object.hasOwn(lush,'leafColorVersion')||Object.hasOwn(lush,'seasonTimingVersion'))throw Error('Invalid lush Tree preferences');const settings=validateTreeRules({...lush,mode:'living-g'});delete settings.mode;result.lush=settings;}
    if(lushH!==undefined){if(!lushH||typeof lushH!=='object'||Array.isArray(lushH)||Object.hasOwn(lushH,'mode')||Object.hasOwn(lushH,'leafColorVersion')||Object.hasOwn(lushH,'seasonTimingVersion'))throw Error('Invalid H Tree preferences');const settings=validateTreeRules({...lushH,mode:'living-h'});delete settings.mode;result.lushH=settings;}
    if(leafDensity!==undefined){if(!Number.isInteger(leafDensity)||leafDensity<0||leafDensity>100)throw Error('Invalid Tree leaf density');result.leafDensity=leafDensity;}
    if(leafColorVariety!==undefined){if(!Number.isInteger(leafColorVariety)||leafColorVariety<0||leafColorVariety>100)throw Error('Invalid Tree leaf color variety');result.leafColorVariety=leafColorVariety;}
    if(seasonsEnabled!==undefined){if(typeof seasonsEnabled!=='boolean')throw Error('Invalid Tree seasons');result.seasonsEnabled=seasonsEnabled;}
    if(seasonLength!==undefined){if(!Number.isInteger(seasonLength)||seasonLength<300||seasonLength>3000||seasonLength%100)throw Error('Invalid Tree season length');result.seasonLength=seasonLength;}
    if(isLivingTreeMode(mode))result.mode=mode;
    return result;
}
export function treeModeRules(preferences,mode=preferences.mode??'classic'){
    const saved=validateTreePreferences(preferences);
    if(mode==='living-h')return validateTreeRules({agingEnabled:true,...saved.lushH,mode,leafColorVersion:1,seasonTimingVersion:1});
    if(mode==='living-g')return validateTreeRules({...saved.lush,mode,leafColorVersion:1,seasonTimingVersion:1});
    return isLivingTreeMode(mode)?validateTreeRules({...saved.living,mode,...(hasTreeFoliage(mode)?{leafColorVersion:1,seasonTimingVersion:1,leafDensity:saved.leafDensity??DEFAULT_TREE_LEAF_DENSITY,leafColorVariety:saved.leafColorVariety??DEFAULT_TREE_LEAF_COLOR_VARIETY,seasonsEnabled:saved.seasonsEnabled??DEFAULT_TREE_SEASONS.seasonsEnabled,seasonLength:saved.seasonLength??DEFAULT_TREE_SEASONS.seasonLength}:{})}):validateTreeRules(Object.fromEntries(TREE_CONTROLS.map(c=>[c.key,saved[c.key]])));
}
export function selectTreePreferencesMode(preferences,mode){
    if(!TREE_MODES.includes(mode))throw Error('Invalid Tree mode');
    return validateTreePreferences({...preferences,mode});
}
export function updateTreePreferences(preferences,rules){
    const saved=validateTreePreferences(preferences),next=validateTreeRules(rules),mode=next.mode??'classic';
    delete next.seasonTimingVersion;
    if(mode==='living-h'){delete next.mode;delete next.leafColorVersion;saved.lushH=next;}
    else if(mode==='living-g'){delete next.mode;delete next.leafColorVersion;saved.lush=next;}
    else if(isLivingTreeMode(mode)){if(hasTreeFoliage(mode)){delete next.leafColorVersion;for(const key of ['leafDensity','leafColorVariety','seasonsEnabled','seasonLength']){saved[key]=next[key];delete next[key];}}delete next.mode;saved.living=next;}else Object.assign(saved,next);
    return selectTreePreferencesMode(saved,mode);
}
export function validateTreeBrush(value={color:null,rainbow:false}){
    if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['color','rainbow'].includes(k))||typeof value.rainbow!=='boolean'||!(value.color===null||typeof value.color==='string'&&/^#[0-9a-f]{6}$/i.test(value.color)))throw Error('Invalid Tree brush');
    return {color:value.color,rainbow:value.rainbow};
}
