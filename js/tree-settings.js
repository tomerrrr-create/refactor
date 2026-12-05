export const DEFAULT_TREE_RULES = Object.freeze({trunkWidth:4.5,lengthBudget:160,branchChance:55,branchInterval:8,curvature:130});
export const DEFAULT_TREE_LIVING_RULES = Object.freeze({...DEFAULT_TREE_RULES,renewal:50,thickening:35,bending:45,bendingDelay:240,mode:'living'});
export const DEFAULT_TREE_LEAF_DENSITY=35;
export const TREE_MODES=Object.freeze(['classic','living-e','living-d','living-c','living','living-a']);
export const isLivingTreeMode=mode=>['living-a','living','living-c','living-d','living-e'].includes(mode);
export const treeLivingVersion=mode=>mode==='living-e'?10:mode==='living-d'?7:mode==='living-a'?4:mode==='living-c'?6:5;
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
export const TREE_LEAF_CONTROLS=Object.freeze([{key:'leafDensity',label:'tree_leaf_density',min:0,max:100,step:1}]);
export const treeControlsForMode=mode=>mode==='living-e'?[...TREE_LIVING_CONTROLS,...TREE_LEAF_CONTROLS]:isLivingTreeMode(mode)?TREE_LIVING_CONTROLS:TREE_CONTROLS;
export function validateTreeRules(value=DEFAULT_TREE_RULES){
    const living=isLivingTreeMode(value?.mode),controls=treeControlsForMode(value?.mode);
    if(!value||typeof value!=='object'||Array.isArray(value)||
       (value.mode!==undefined&&!TREE_MODES.includes(value.mode))||Object.keys(value).some(key=>key!=='mode'&&!controls.some(c=>c.key===key)))throw Error('Invalid Tree settings');
    const rules={...(living?DEFAULT_TREE_LIVING_RULES:DEFAULT_TREE_RULES),...(value.mode==='living-e'?{leafDensity:DEFAULT_TREE_LEAF_DENSITY}:{}),...value};
    if(!living)delete rules.mode;
    for(const c of controls)if(!Number.isFinite(rules[c.key])||rules[c.key]<c.min||rules[c.key]>c.max||Math.abs(rules[c.key]/c.step-Math.round(rules[c.key]/c.step))>1e-8)throw Error('Invalid Tree setting: '+c.key);
    return rules;
}
export function validateTreePreferences(value=DEFAULT_TREE_RULES){
    if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!['mode','living','leafDensity',...TREE_CONTROLS.map(c=>c.key)].includes(key))||(value.mode!==undefined&&!TREE_MODES.includes(value.mode)))throw Error('Invalid Tree preferences');
    const {living,mode,leafDensity,...classic}=value,result=validateTreeRules(classic);
    if(living!==undefined){if(!living||typeof living!=='object'||Array.isArray(living)||Object.hasOwn(living,'mode'))throw Error('Invalid living Tree preferences');const settings=validateTreeRules({...living,mode:'living'});delete settings.mode;result.living=settings;}
    if(leafDensity!==undefined){if(!Number.isInteger(leafDensity)||leafDensity<0||leafDensity>100)throw Error('Invalid Tree leaf density');result.leafDensity=leafDensity;}
    if(isLivingTreeMode(mode))result.mode=mode;
    return result;
}
export function treeModeRules(preferences,mode=preferences.mode??'classic'){
    const saved=validateTreePreferences(preferences);
    return isLivingTreeMode(mode)?validateTreeRules({...saved.living,mode,...(mode==='living-e'?{leafDensity:saved.leafDensity??DEFAULT_TREE_LEAF_DENSITY}:{})}):validateTreeRules(Object.fromEntries(TREE_CONTROLS.map(c=>[c.key,saved[c.key]])));
}
export function selectTreePreferencesMode(preferences,mode){
    if(!TREE_MODES.includes(mode))throw Error('Invalid Tree mode');
    return validateTreePreferences({...preferences,mode});
}
export function updateTreePreferences(preferences,rules){
    const saved=validateTreePreferences(preferences),next=validateTreeRules(rules),mode=next.mode??'classic';
    if(isLivingTreeMode(mode)){if(mode==='living-e'){saved.leafDensity=next.leafDensity;delete next.leafDensity;}delete next.mode;saved.living=next;}else Object.assign(saved,next);
    return selectTreePreferencesMode(saved,mode);
}
export function validateTreeBrush(value={color:null,rainbow:false}){
    if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['color','rainbow'].includes(k))||typeof value.rainbow!=='boolean'||!(value.color===null||typeof value.color==='string'&&/^#[0-9a-f]{6}$/i.test(value.color)))throw Error('Invalid Tree brush');
    return {color:value.color,rainbow:value.rainbow};
}
