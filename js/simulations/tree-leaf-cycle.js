import {treeLifeAge} from './tree-season-time.js';
import {advanceSeasonalLeaf,seasonalLeafClock,recruitTreeSeasonLeaves} from './tree-seasons.js';
import {updateTreeGroundLeaves,drawTreeGroundLeaves} from './tree-leaf-ground.js';
import {updateTreeLeaves,leafPaletteChoices,leafPaletteChoice,paintTreeLeaf} from './tree-leaves.js';
export const MAX_FALLING_TREE_LEAVES=320;
export function treeLeafCycle(leaf,clock){
    const mature=360+leaf.seed%241,aging=160+(leaf.seed>>>8)%121,rest=120+(leaf.seed>>>16)%181;
    const shedAt=120+mature+aging,period=shedAt+rest,age=Math.max(0,clock-leaf.born),phaseAge=age%period;
    return {cycle:Math.floor(age/period),phaseAge,shedAt,period,
        phase:phaseAge<120?'budding':phaseAge<120+mature?'mature':phaseAge<shedAt?'aging':'rest',
        growth:Math.min(1,phaseAge/120),aging:Math.max(0,Math.min(1,(phaseAge-120-mature)/aging))};
}
export function fallingTreeLeafPose(leaf,n,clock){
    const age=treeLifeAge(leaf,clock),phase=(leaf.seed%628)/100;
    const speed=Math.max(.16,n*.0023)*(.85+((leaf.seed>>>9)%31)/100);
    const amplitude=Math.max(.35,n*.01)*(.65+((leaf.seed>>>17)%51)/100);
    const drift=Math.max(.012,n*.00012)*(((leaf.seed>>>3)%101)/100-.5);
    return {x:leaf.x+(Math.sin(phase+age*.035)-Math.sin(phase))*amplitude+age*drift,
        y:leaf.y+age*speed,angle:leaf.angle+Math.sin(age*.045)*.65+age*.008*(leaf.seed&1?1:-1)};
}
export function agingTreeLeafInk(palette,young,wood,background,variety=0){
    const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),colors=palette.map(rgb);
    let best=young,score=-Infinity;
    for(let i=0;i<colors.length;i++){
        if(i===background||palette[i]===palette[young])continue;
        const [r,g,b]=colors[i],contrast=colors[i].reduce((sum,c,j)=>sum+(c-colors[background][j])**2,0);
        if(contrast<900)continue;
        const value=(r-b)*1.2+(r-g)*.6+Math.sqrt(contrast)*.2;
        if(value>score||(value===score&&palette[i].toLowerCase()<palette[best].toLowerCase())){best=i;score=value;}
    }
    if(!variety)return best;
    // Follow the individual starting shade into a muted, warmer palette shade.
    // Blend from the legacy target so zero remains exactly the old lifecycle.
    const [r,g,b]=colors[young],light=r*.2126+g*.7152+b*.0722,t=variety/100;
    const muted=[Math.min(255,r*.78+light*.12+20),Math.min(255,g*.7+light*.1+8),Math.min(255,b*.6+light*.12)];
    const target=muted.map((c,i)=>colors[best][i]*(1-t)+c*t);
    score=Infinity;
    for(let i=0;i<colors.length;i++){
        if(i===background||colors[i].reduce((sum,c,j)=>sum+(c-colors[background][j])**2,0)<900)continue;
        const value=colors[i].reduce((sum,c,j)=>sum+(c-target[j])**2,0);
        if(value<score||(value===score&&palette[i].toLowerCase()<palette[best].toLowerCase())){score=value;best=i;}
    }
    return best;
}
function clusterPose(living,leaf){
    const node=living.nodes[leaf.node],parent=living.nodes[node.parent];
    const heading=parent?Math.atan2(node.py-parent.py,node.px-parent.px):-Math.PI/2;
    return {node,heading,x:node.px+Math.cos(heading)*.4,y:node.py+Math.sin(heading)*.4};
}
export function updateTreeLeafCycle(living,n,density,palette,background,season=null,variety=0,colorVersion=1){
    if(living.version>=11)updateTreeGroundLeaves(living,n,leaf=>fallingTreeLeafPose(leaf,n,living.clock),undefined,season?.timingScale??1);
    else living.fallingLeaves=living.fallingLeaves.filter(leaf=>living.clock-leaf.born<=720&&fallingTreeLeafPose(leaf,n,living.clock).y<n+Math.max(3,n*.025));
    for(const leaf of living.leaves){
        const transition=living.version>=12?advanceSeasonalLeaf(leaf,living.clock,season,treeLeafCycle):null;
        if(!density||leaf.seed%100>=density)continue;
        const cycle=transition?.cycle??treeLeafCycle(leaf,living.clock);if(transition?!transition.shed:cycle.phaseAge!==cycle.shedAt)continue;
        const origin=clusterPose(living,leaf);if(origin.x< -n*.025||origin.x>n*1.025||origin.y< -n*.025||origin.y>n)continue;
        const choices=leafPaletteChoices(palette,origin.node.ink,background,variety);
        for(const side of [-1,1]){
            const young=leafPaletteChoice(choices,leaf.seed,side),ink=agingTreeLeafInk(palette,young,origin.node.ink,background,colorVersion?variety:0);
            const seed=(leaf.seed^Math.imul(cycle.cycle+1,2654435761)^Math.imul(side+2,2246822519))>>>0;
            living.fallingLeaves.push({x:origin.x,y:origin.y,angle:origin.heading+side*(.8+(leaf.seed%19)/100),born:living.clock,...(season?.timingScale!==undefined?{seasonAge:0}:{}),seed,shape:leaf.seed,ink,...(colorVersion&&variety?{colorVariety:variety}:{})});
        }
    }
    if(living.fallingLeaves.length>MAX_FALLING_TREE_LEAVES)living.fallingLeaves=living.fallingLeaves.slice(-MAX_FALLING_TREE_LEAVES);
    if(living.version<12||recruitTreeSeasonLeaves(living.clock,season))updateTreeLeaves(living,n,density,season?.timingScale??1);
}
export function drawCyclingTreeLeaves(living,n,palette,density,background,paint,variety=0,colorVersion=1){
    if(!density)return;
    if(living.version>=11)drawTreeGroundLeaves(living,n,palette,density,background,paint);
    const inks=new Map();
    for(const leaf of living.leaves){
        if(leaf.seed%100>=density)continue;
        const cycle=treeLeafCycle(leaf,living.version>=12?seasonalLeafClock(leaf,living.clock):living.clock);if(cycle.phase==='rest'||!cycle.growth)continue;
        const origin=clusterPose(living,leaf);
        if(!inks.has(origin.node.ink)){
            const choices=leafPaletteChoices(palette,origin.node.ink,background,variety);
            inks.set(origin.node.ink,{choices,old:new Map()});
        }
        const inksForWood=inks.get(origin.node.ink);
        for(const side of [-1,1]){
            const young=leafPaletteChoice(inksForWood.choices,leaf.seed,side);
            if(!inksForWood.old.has(young))inksForWood.old.set(young,agingTreeLeafInk(palette,young,origin.node.ink,background,colorVersion?variety:0));
            const old=inksForWood.old.get(young);
            paintTreeLeaf(n,origin,origin.heading+side*(.8+(leaf.seed%19)/100),leaf.seed,cycle.growth,(x,y,u,v)=>{
            const rank=((Math.imul(Math.round(u*8)+leaf.seed,73856093)^Math.imul(Math.round(v*8),19349663))>>>0)/0x100000000;
            paint(x,y,cycle.aging>rank?old:young);
        });}
    }
    for(const leaf of living.fallingLeaves){
        if(leaf.shape%100>=density)continue;
        const pose=fallingTreeLeafPose(leaf,n,living.clock);
        paintTreeLeaf(n,pose,pose.angle,leaf.shape,1,(x,y)=>paint(x,y,leaf.ink));
    }
}
