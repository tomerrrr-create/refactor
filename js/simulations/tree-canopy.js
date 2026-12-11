import {treeRetirementOpacity} from './tree-aging.js';
import {leafPaletteChoices,paintTreeLeaf} from './tree-leaves.js';
import {agingTreeLeafInk,fallingTreeLeafPose} from './tree-leaf-cycle.js';
import {advanceSeasonalLeaf,seasonalLeafClock} from './tree-seasons.js';
import {updateTreeGroundLeaves,drawTreeGroundLeaves} from './tree-leaf-ground.js';
export const MAX_CANOPY_SITES=640,MAX_CANOPY_FALLING=960,MAX_CANOPY_GROUND=384;
export const canopyHash=value=>{value=Math.imul(value^(value>>>16),0x7feb352d);value=Math.imul(value^(value>>>15),0x846ca68b);return (value^(value>>>16))>>>0;};
const unit=seed=>canopyHash(seed)/0x100000000;
export function canopyLeafCycle(leaf,clock){
    const budding=100+leaf.seed%61,mature=680+(leaf.seed>>>7)%441,aging=200+(leaf.seed>>>14)%161,rest=200+(leaf.seed>>>21)%241;
    const shedAt=budding+mature+aging,period=shedAt+rest,age=Math.max(0,clock-leaf.born),phaseAge=age%period;
    return {cycle:Math.floor(age/period),phaseAge,shedAt,period,phase:phaseAge<budding?'budding':phaseAge<budding+mature?'mature':phaseAge<shedAt?'aging':'rest',growth:Math.min(1,phaseAge/budding),aging:Math.max(0,Math.min(1,(phaseAge-budding-mature)/aging))};
}
export function canopyAnchor(living,nodeIndex){
    const node=living.nodes[nodeIndex],parent=living.nodes[node.parent];
    return {x:node.px,y:node.py,heading:parent?Math.atan2(node.py-parent.py,node.px-parent.px):-Math.PI/2,node};
}
export function canopyLeafPose(living,leaf,n,slot,scale){
    const anchor=canopyAnchor(living,leaf.node),seed=canopyHash(leaf.seed^Math.imul(slot+1,2654435761)),side=slot%2?1:-1;
    const angle=anchor.heading+side*(.45+unit(seed^0x91)*1.15),radius=n*.018*scale*(.25+unit(seed^0x42)*.75);
    return {x:anchor.x+Math.cos(angle)*radius,y:anchor.y+Math.sin(angle)*radius,angle,seed};
}
// Pure palette caches are bounded and independent of history/RNG.
const paletteCache=new Map();
function canopyColors(palette,wood,background,variety){
    const key=palette.join(',')+'/'+wood+'/'+background+'/'+variety;
    if(paletteCache.has(key))return paletteCache.get(key);
    const colors=palette.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))),pool=leafPaletteChoices(palette,wood,background,variety),families=new Map(),aged=new Map();
    const result={family(seed){
        const base=pool[Math.floor(unit(seed)*pool.length)];
        if(!families.has(base))families.set(base,[...pool].sort((a,b)=>colors[a].reduce((s,c,i)=>s+(c-colors[base][i])**2,0)-colors[b].reduce((s,c,i)=>s+(c-colors[base][i])**2,0)||palette[a].toLowerCase().localeCompare(palette[b].toLowerCase())).slice(0,5));
        return families.get(base);
    },inks(young){if(!aged.has(young))aged.set(young,agingTreeLeafInk(palette,young,wood,background,variety));return {young,old:aged.get(young)};}};
    if(paletteCache.size>=8)paletteCache.delete(paletteCache.keys().next().value);paletteCache.set(key,result);return result;
}
export function canopyLeafInks(living,leaf,pose,palette,background,variety,styles){
    const wood=living.nodes[leaf.node].ink;if(!styles.has(wood))styles.set(wood,canopyColors(palette,wood,background,variety));
    const style=styles.get(wood),family=style.family(leaf.seed);
    return style.inks(family[Math.floor(unit(pose.seed^0x2b)*family.length)]);
}
export function recruitTreeCanopy(living,n,rules,season){
    if(living.clock%8||(!rules.leafDensity&&!rules.flowerDensity&&!rules.fruitDensity)||season?.recruit===0)return;
    const limit=Math.min(MAX_CANOPY_SITES,Math.max(48,Math.round(n*2.2)));if(living.leaves.length>=limit)return;
    const spacing=Math.max(1.8,n*.016),cells=new Map(),attached=new Set(living.leaves.map(v=>v.node));
    const key=(x,y)=>Math.floor(x/spacing)+','+Math.floor(y/spacing);
    for(const leaf of living.leaves){const node=living.nodes[leaf.node],k=key(node.px,node.py);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(node);}
    let added=0;
    for(let attempt=0;attempt<Math.min(384,living.nodes.length)&&added<24&&living.leaves.length<limit;attempt++){
        const index=living.canopyCursor++%living.nodes.length,node=living.nodes[index];
        if(node.retirement!==undefined||attached.has(index)||node.order<1||node.base>Math.max(.8,n*.022)||living.clock-node.born<40/(season?.timingScale??1)||node.px<3||node.py<3||node.px>n-4||node.py>n-4)continue;
        let crowded=false;const gx=Math.floor(node.px/spacing),gy=Math.floor(node.py/spacing);
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)for(const other of cells.get((gx+dx)+','+(gy+dy))??[])if(Math.hypot(node.px-other.px,node.py-other.py)<spacing)crowded=true;
        if(crowded)continue;
        const seed=canopyHash(Math.round(node.x*1024)^Math.imul(Math.round(node.y*1024),19349663)^Math.imul(node.born+1,83492791));
        living.leaves.push({node:index,born:living.clock,seed});attached.add(index);const k=key(node.px,node.py);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(node);added++;
    }
}
export function updateTreeCanopy(living,n,rules,palette,background,season){
    updateTreeGroundLeaves(living,n,leaf=>fallingTreeLeafPose(leaf,n,living.clock),Math.min(MAX_CANOPY_GROUND,Math.max(32,n*2)),season?.timingScale??1);
    const scale=rules.leafSize/100,styles=new Map();
    for(const leaf of living.leaves){
        const transition=advanceSeasonalLeaf(leaf,living.clock,season,canopyLeafCycle);if(!transition.shed||!rules.leafDensity)continue;
        for(let slot=0;slot<7+leaf.seed%3;slot++){
            const pose=canopyLeafPose(living,leaf,n,slot,scale);if(pose.seed%100>=rules.leafDensity||pose.x<0||pose.x>=n||pose.y<0||pose.y>=n)continue;
            const {old:ink}=canopyLeafInks(living,leaf,pose,palette,background,rules.leafColorVariety,styles);
            living.fallingLeaves.push({x:pose.x,y:pose.y,angle:pose.angle,born:living.clock,...(season?.timingScale!==undefined?{seasonAge:0}:{}),seed:canopyHash(pose.seed^transition.cycle.cycle),shape:pose.seed,ink,scale,...(rules.leafColorVariety?{colorVariety:rules.leafColorVariety}:{})});
        }
    }
    if(living.fallingLeaves.length>MAX_CANOPY_FALLING)living.fallingLeaves=living.fallingLeaves.slice(-MAX_CANOPY_FALLING);
    recruitTreeCanopy(living,n,rules,season);
}
export function drawTreeCanopy(living,n,rules,palette,background,paint,cycleFor=null){
    const density=rules.leafDensity;if(!density)return;
    drawTreeGroundLeaves(living,n,palette,density,background,paint);
    const scale=rules.leafSize/100,styles=new Map();
    for(const leaf of living.leaves){
        const sharedCycle=cycleFor?null:canopyLeafCycle(leaf,seasonalLeafClock(leaf,living.clock));if(sharedCycle&&(sharedCycle.phase==='rest'||!sharedCycle.growth))continue;
        for(let slot=0;slot<7+leaf.seed%3;slot++){
            const pose=canopyLeafPose(living,leaf,n,slot,scale);if(pose.seed%100>=density*treeRetirementOpacity(living.nodes[leaf.node]))continue;
            const cycle=cycleFor?cycleFor(leaf,slot):sharedCycle;if(cycle.phase==='rest'||!cycle.growth)continue;
            const inks=canopyLeafInks(living,leaf,pose,palette,background,rules.leafColorVariety,styles);
            paintTreeLeaf(n,pose,pose.angle,pose.seed,cycle.growth,(x,y,u,v)=>{const rank=unit(Math.round(u*8)^Math.imul(Math.round(v*8),19349663)^pose.seed);paint(x,y,cycle.aging>rank?inks.old:inks.young);},scale);
        }
    }
    for(const leaf of living.fallingLeaves){if(leaf.shape%100>=density)continue;const pose=fallingTreeLeafPose(leaf,n,living.clock);paintTreeLeaf(n,pose,pose.angle,leaf.shape,1,(x,y)=>paint(x,y,leaf.ink),leaf.scale??1);}
}
