import {createTreeSpace} from './tree-space.js';

// Generation clocks only: no wall time, UI sampling, or extra random draws.
export const TREE_AGING_QUIET=200,TREE_AGING_RAMP=1200,TREE_RETIRE_DURATION=600;
const baseline=living=>living.nodes.map(node=>[node.px,node.py,node.width]);
export function resetTreeAgingProbe(living){
    if(!living.aging)return;
    living.aging.baseline=living.aging.started?[]:baseline(living);living.aging.quiet=0;
}
export function observeTreeAging(living,rules){
    if(!rules.agingEnabled||living.version!==15)return;
    const aging=living.aging??={version:1,started:false,quiet:0,probeTicks:0,elapsed:0,retired:0,renewed:0,lastRetirement:0,baseline:baseline(living)};
    if(aging.started||++aging.probeTicks%20)return;
    // Ignore foliage and sub-cell drift, but compare against the beginning of
    // the quiet interval so many tiny changes cannot conceal real movement.
    const quiet=living.nodes.length<=aging.baseline.length+2&&aging.baseline.every((v,i)=>{
        const node=living.nodes[i];return node&&Math.hypot(node.px-v[0],node.py-v[1])<.5&&Math.abs(node.width-v[2])<.25;
    });
    if(!quiet){resetTreeAgingProbe(living);return;}
    aging.quiet=Math.min(TREE_AGING_QUIET,aging.quiet+20);
    if(aging.quiet===TREE_AGING_QUIET){aging.started=true;aging.baseline=[];}
}

export const treeRetirementOpacity=node=>node.retirement===undefined?1:Math.max(0,1-node.retirement/TREE_RETIRE_DURATION);
// One bounded extra angle per branch (at its fork), never per tiny segment.
export function treeAgingTorque(node,parent,heading){
    if(!node.senescenceAge||node.order<=0||!node.agingFork&&parent.order===node.order)return 0;
    const t=Math.min(1,node.senescenceAge/TREE_AGING_RAMP),smooth=t*t*(3-2*t);
    return Math.sign(Math.cos(heading))*Math.PI/18*smooth;
}

function remapAfterRetirement(living,state,removed){
    const map=[],nodes=[];
    living.nodes.forEach((node,i)=>{
        if(removed.has(i)){map[i]=-1;return;}
        map[i]=nodes.length;nodes.push({...node,parent:node.parent<0?-1:map[node.parent],root:map[node.root]??nodes.length});
    });
    living.nodes=nodes;
    state.tips=state.tips.filter(tip=>!removed.has(tip.node)).map(tip=>({...tip,node:map[tip.node]}));
    for(const key of ['leaves','fruits','budSites'])living[key]=living[key].filter(item=>!removed.has(item.node)).map(item=>({...item,node:map[item.node]}));
    living.sheddingCursor%=Math.max(1,living.leaves.length);
    resetTreeAgingProbe(living);
    return map;
}

function renewAt(living,state,parent,n,rules,board,heading){
    if(parent===undefined||state.tips.length>=32||rules.renewal<=0)return;
    const node=living.nodes[parent],space=createTreeSpace(living,n,board),width=Math.max(.65,Math.min(node.width*.45,living.nodes[node.root].base*.22));
    const up=a=>Math.max(-Math.PI+.12,Math.min(-.12,Math.atan2(Math.sin(a),Math.cos(a))));
    const limit=n*.24*Math.sqrt(rules.lengthBudget/160);
    let best;
    for(const offset of [0,-.25,.25,-.5,.5]){
        const angle=up(heading+offset),path=space.corridor({x:node.px,y:node.py},angle,limit,width);
        if(path.open<Math.max(4,n*.025)||best&&path.open<=best.open)continue;
        best={angle,...path};
    }
    if(!best)return;
    const segment=Math.max(2,n*(.035+.04*rules.branchInterval/40));
    state.tips.push({x:node.x,y:node.y,angle:best.angle-node.bend,age:0,node:parent,bud:true,rejuvenated:true,width,budget:Math.max(0,best.distance-.8),segment,remaining:segment,depth:0});
}

export function advanceTreeAging(living,state,n,rules,board){
    const aging=living.aging;
    if(!rules.agingEnabled||living.version!==15||!aging?.started)return;
    aging.elapsed++;
    for(const node of living.nodes){
        if(node.order>0&&living.clock-node.born>=600)node.senescenceAge=Math.min(TREE_AGING_RAMP,(node.senescenceAge??0)+1);
        if(node.retirement!==undefined)node.retirement++;
    }
    const removed=new Set();
    living.nodes.forEach((node,i)=>{if(node.retirement>=TREE_RETIRE_DURATION)removed.add(i);});
    if(removed.size){
        const index=removed.values().next().value,node=living.nodes[index],parent=node.parent;
        const support=living.nodes[parent],heading=Math.atan2(node.py-support.py,node.px-support.px);
        const map=remapAfterRetirement(living,state,removed);aging.retired++;aging.lastRetirement=aging.elapsed;
        renewAt(living,state,map[parent],n,rules,board,heading);
        return;
    }
    if(aging.elapsed-aging.lastRetirement<TREE_AGING_RAMP||living.nodes.some(node=>node.retirement!==undefined))return;
    // Retire one small, old lateral subtree. Roots and first-order structure,
    // including anything supporting a growing tip, are never candidates.
    const sizes=living.nodes.map(()=>1),active=new Set(state.tips.map(tip=>tip.node));
    for(let i=living.nodes.length-1;i>=0;i--){const node=living.nodes[i];if(node.parent>=0){sizes[node.parent]+=sizes[i];if(active.has(i))active.add(node.parent);}}
    let chosen=-1;
    for(let i=0;i<living.nodes.length;i++){
        const node=living.nodes[i],parent=living.nodes[node.parent];
        if(node.order<1||node.order===1&&node.born===0||!parent||!node.agingFork&&parent.order===node.order||active.has(i)||living.clock-node.born<1200||sizes[i]<3||sizes[i]>Math.min(120,Math.max(12,living.nodes.length*.12)))continue;
        if(chosen<0||node.born<living.nodes[chosen].born)chosen=i;
    }
    if(chosen<0)return;
    const retiring=new Set([chosen]);
    living.nodes.forEach((node,i)=>{if(retiring.has(node.parent))retiring.add(i);if(retiring.has(i))node.retirement=0;});
}

export function restoreTreeAging(living){
    const a=living.aging;if(a===undefined)return undefined;
    if(living.version!==15||!a||a.version!==1||typeof a.started!=='boolean'||!['quiet','probeTicks','elapsed','retired','renewed','lastRetirement'].every(key=>Number.isSafeInteger(a[key])&&a[key]>=0)||a.quiet>TREE_AGING_QUIET||a.lastRetirement>a.elapsed||a.elapsed>living.clock||!Array.isArray(a.baseline)||a.baseline.length>living.nodes.length||a.baseline.some(v=>!Array.isArray(v)||v.length!==3||v.some(x=>!Number.isFinite(x))))throw Error('Invalid Tree aging state');
    return {...a,baseline:a.baseline.map(v=>[...v])};
}
