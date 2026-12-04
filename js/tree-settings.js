export const DEFAULT_TREE_RULES = Object.freeze({trunkWidth:4.5,lengthBudget:160,branchChance:55,branchInterval:8,curvature:130});
export const TREE_CONTROLS = Object.freeze([
    {key:'trunkWidth',label:'tree_trunk_width',min:.5,max:15,step:.5},
    {key:'lengthBudget',label:'tree_length_budget',min:30,max:400,step:10},
    {key:'branchChance',label:'cracks_branch_chance',min:0,max:100,step:1},
    {key:'branchInterval',label:'tree_branch_spacing',min:1,max:40,step:1},
    {key:'curvature',label:'cracks_curvature',min:0,max:200,step:1}
]);
export function validateTreeRules(value=DEFAULT_TREE_RULES){
    if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!TREE_CONTROLS.some(c=>c.key===key)))throw Error('Invalid Tree settings');
    const rules={...DEFAULT_TREE_RULES,...value};
    for(const c of TREE_CONTROLS)if(!Number.isFinite(rules[c.key])||rules[c.key]<c.min||rules[c.key]>c.max||Math.abs(rules[c.key]/c.step-Math.round(rules[c.key]/c.step))>1e-8)throw Error('Invalid Tree setting: '+c.key);
    return rules;
}

export function validateTreeBrush(value={color:null,rainbow:false}){
    if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['color','rainbow'].includes(k))||typeof value.rainbow!=='boolean'||!(value.color===null||typeof value.color==='string'&&/^#[0-9a-f]{6}$/i.test(value.color)))throw Error('Invalid Tree brush');
    return {color:value.color,rainbow:value.rainbow};
}
