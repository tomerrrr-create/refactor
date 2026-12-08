import {treeLifeAge,advanceTreeLifeAge} from './tree-season-time.js';
import {canopyHash,canopyLeafPose,canopyLeafInks,recruitTreeCanopy,drawTreeCanopy,MAX_CANOPY_SITES,MAX_CANOPY_GROUND} from './tree-canopy.js';
import {fallingTreeLeafPose} from './tree-leaf-cycle.js';
import {updateTreeGroundLeaves} from './tree-leaf-ground.js';
// A bounded source, not deletion of visible particles, controls peak work.
export const MAX_H_RELEASE=6,MAX_H_FALLING=MAX_H_RELEASE*720,MAX_H_PARTICLES=MAX_H_RELEASE*(720+1500);
export function canopyBladeCycle(leaf,slot){
    const blade=leaf.blades[slot],seed=canopyHash(leaf.seed^Math.imul(slot+1,2654435761));
    const budding=100+leaf.seed%61,mature=680+(leaf.seed>>>7)%441+seed%601,aging=200+(leaf.seed>>>14)%161,rest=200+(leaf.seed>>>21)%241;
    const shedAt=budding+mature+aging,period=shedAt+rest,age=blade.age;
    return {cycle:blade.cycle,phaseAge:age,shedAt,period,phase:age<budding?'budding':age<budding+mature?'mature':age<shedAt?'aging':'rest',growth:Math.min(1,age/budding),aging:Math.max(0,Math.min(1,(age-budding-mature)/aging))};
}
function updateGradualGround(living,n,timingScale){
    // Landing never evicts a visible older leaf. Excess litter decomposes smoothly.
    updateTreeGroundLeaves(living,n,leaf=>fallingTreeLeafPose(leaf,n,living.clock),Infinity,timingScale,true);
    const target=Math.min(MAX_CANOPY_GROUND,Math.max(32,n*2));
    let excess=living.groundLeaves.filter(leaf=>leaf.fadeStart===undefined).length-target;
    if(excess<=0)return;
    for(const leaf of living.groundLeaves){
        if(leaf.fadeStart!==undefined||treeLifeAge(leaf,living.clock)<180)continue;
        leaf.fadeStart=living.clock;if(leaf.seasonAge!==undefined)leaf.fadeAge=leaf.seasonAge;if(--excess<=0)break;
    }
}
export function updateStaggeredTreeCanopy(living,n,rules,palette,background,season){
    const timingScale=season?.timingScale??1;
    updateGradualGround(living,n,timingScale);
    const scale=rules.leafSize/100,styles=new Map(),count=living.leaves.length,start=count?living.sheddingCursor%count:0;
    const allowance=Math.min(MAX_H_RELEASE,Math.max(1,Math.ceil(n/85)))*timingScale+(living.sheddingCredit??0),releaseLimit=Math.floor(allowance);
    if(timingScale!==1||living.sheddingCredit!==undefined)living.sheddingCredit=allowance-releaseLimit;
    let released=0;
    for(let offset=0;offset<count;offset++){
        const leaf=living.leaves[(start+offset)%count];
        advanceTreeLifeAge(leaf,living.clock,timingScale);
        for(let slot=0;slot<leaf.blades.length;slot++){
            const blade=leaf.blades[slot],cycle=canopyBladeCycle(leaf,slot),pose=canopyLeafPose(living,leaf,n,slot,scale);
            const speed=season?season[cycle.phase]*(.95+(pose.seed%11)/100):1;
            let next=blade.age+speed*timingScale;
            if(blade.age<cycle.shedAt&&next>=cycle.shedAt&&pose.seed%100<rules.leafDensity&&pose.x>=0&&pose.x<n&&pose.y>=0&&pose.y<n){
                if(released>=releaseLimit||living.fallingLeaves.length>=MAX_H_FALLING||living.fallingLeaves.length+living.groundLeaves.length>=MAX_H_PARTICLES){
                    // Keep the aged leaf visibly attached until it can actually fall.
                    next=cycle.shedAt-1e-6;
                }else{
                    const {old:ink}=canopyLeafInks(living,leaf,pose,palette,background,rules.leafColorVariety,styles);
                    living.fallingLeaves.push({x:pose.x,y:pose.y,angle:pose.angle,born:living.clock,...(timingScale!==1?{seasonAge:0}:{}),seed:canopyHash(pose.seed^blade.cycle),shape:pose.seed,ink,scale,...(rules.leafColorVariety?{colorVariety:rules.leafColorVariety}:{})});released++;
                }
            }
            if(next>=cycle.period){next%=cycle.period;blade.cycle++;}blade.age=next;
        }
    }
    living.sheddingCursor=count?(start+1)%count:0;
    recruitTreeCanopy(living,n,rules,season);
    for(const leaf of living.leaves)if(!leaf.blades)leaf.blades=Array.from({length:7+leaf.seed%3},()=>({age:0,cycle:0}));
}
export const drawStaggeredTreeCanopy=(living,n,rules,palette,background,paint)=>drawTreeCanopy(living,n,rules,palette,background,paint,canopyBladeCycle);
export function validateStaggeredTreeCanopy(living){
    if(!Number.isSafeInteger(living.sheddingCursor)||living.sheddingCursor<0||living.sheddingCursor>=Math.max(1,living.leaves.length)||living.leaves.length>MAX_CANOPY_SITES||living.fallingLeaves.length>MAX_H_FALLING||living.fallingLeaves.length+living.groundLeaves.length>MAX_H_PARTICLES)throw Error('Invalid H Tree canopy');
    if(living.sheddingCredit!==undefined&&(!Number.isFinite(living.sheddingCredit)||living.sheddingCredit<0||living.sheddingCredit>=1))throw Error('Invalid H Tree shedding credit');
    for(const leaf of living.leaves){
        if(!Array.isArray(leaf.blades)||leaf.blades.length!==7+leaf.seed%3)throw Error('Invalid H Tree blades');
        for(let slot=0;slot<leaf.blades.length;slot++){const blade=leaf.blades[slot];if(!blade||!Number.isFinite(blade.age)||blade.age<0||blade.age>=canopyBladeCycle(leaf,slot).period||!Number.isSafeInteger(blade.cycle)||blade.cycle<0||blade.cycle>living.clock)throw Error('Invalid H Tree blade clock');}
    }
    for(const leaf of living.groundLeaves)if(leaf.fadeStart!==undefined&&(!Number.isSafeInteger(leaf.fadeStart)||leaf.fadeStart<leaf.born||leaf.fadeStart>living.clock))throw Error('Invalid H Tree ground fade');
}
