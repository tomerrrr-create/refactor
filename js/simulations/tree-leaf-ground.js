import {treeLifeAge,advanceTreeLifeAge} from './tree-season-time.js';
import {paintTreeLeaf,treeLeafDimensions} from './tree-leaves.js';
export const MAX_GROUND_TREE_LEAVES=256;
export function groundTreeLeafState(leaf,clock){
    const age=treeLifeAge(leaf,clock),life=900+((leaf.seed>>>5)%601);
    return {age,life,darkening:Math.max(0,Math.min(1,(age-180)/500)),fade:Math.max(0,Math.min(1,(age-(life-300))/300),leaf.fadeStart===undefined?0:Math.min(1,(leaf.fadeAge===undefined?clock-leaf.fadeStart:age-leaf.fadeAge)/180))};
}
export function groundTreeLeafPose(leaf,n,clock){
    const age=treeLifeAge(leaf,clock),progress=Math.min(1,age/24),ease=progress*progress*(3-2*progress);
    const rest=(Math.cos(leaf.angle)<0?Math.PI:0)+(((leaf.seed>>>11)%21)/100-.1);
    const delta=Math.atan2(Math.sin(rest-leaf.angle),Math.cos(rest-leaf.angle)),angle=leaf.angle+delta*ease;
    const {length,width}=treeLeafDimensions(n,leaf.shape,1,leaf.scale??1);
    return {x:leaf.x-Math.cos(angle)*length*.5,y:leaf.y-Math.max(0,Math.sin(angle)*length)-Math.abs(Math.cos(angle))*width,angle};
}
export function updateTreeGroundLeaves(living,n,fallingPose,capacity=Math.min(MAX_GROUND_TREE_LEAVES,Math.max(24,n)),timingScale=1,gradual=false){
    for(const leaf of living.groundLeaves)advanceTreeLifeAge(leaf,living.clock,timingScale);
    if(gradual)living.groundLeaves=living.groundLeaves.filter(leaf=>groundTreeLeafState(leaf,living.clock).fade<1);
    living.groundLeaves=living.groundLeaves.filter(leaf=>{const state=groundTreeLeafState(leaf,living.clock);return state.age<state.life;});
    const stillFalling=[];
    for(const leaf of living.fallingLeaves){
        advanceTreeLifeAge(leaf,living.clock,timingScale);
        if(treeLifeAge(leaf,living.clock)>720)continue;
        const pose=fallingPose(leaf),{length,width}=treeLeafDimensions(n,leaf.shape,1,leaf.scale??1);
        const center=pose.x+Math.cos(pose.angle)*length*.5;
        if(center< -length*.5||center>n-1+length*.5){stillFalling.push(leaf);continue;}
        const bottom=pose.y+Math.max(0,Math.sin(pose.angle)*length)+Math.abs(Math.cos(pose.angle))*width;
        if(bottom<n-1-Math.max(.6,n*.012)-.3){stillFalling.push(leaf);continue;}
        const x=Math.max(0,Math.min(n-1,center)),radius=Math.max(3,n*.018);
        const neighbors=living.groundLeaves.filter(other=>Math.abs(other.x-x)<radius).length;
        const lift=Math.min(Math.max(.6,n*.012),neighbors*.12)+((leaf.seed>>>19)%31)/100;
        const y=Math.max(0,n-1-lift);
        if(bottom<y){stillFalling.push(leaf);continue;}
        living.groundLeaves.push({x,y,angle:Math.atan2(Math.sin(pose.angle),Math.cos(pose.angle)),born:living.clock,...(leaf.seasonAge!==undefined?{seasonAge:0}:{}),seed:leaf.seed,shape:leaf.shape,ink:leaf.ink,...(leaf.colorVariety?{colorVariety:leaf.colorVariety}:{}),...(leaf.scale!==undefined?{scale:leaf.scale}:{})});
    }
    living.fallingLeaves=stillFalling;
    const limit=capacity;
    if(living.groundLeaves.length>limit)living.groundLeaves=living.groundLeaves.slice(-limit);
}
export function darkGroundLeafInk(palette,ink,background,variety=0){
    const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),colors=palette.map(rgb);
    const light=c=>c[0]*.2126+c[1]*.7152+c[2]*.0722,target=light(colors[ink])*.55;
    let best=ink,score=Infinity;
    for(let i=0;i<colors.length;i++){
        const contrast=colors[i].reduce((sum,c,j)=>sum+(c-colors[background][j])**2,0);
        if(i===background||light(colors[i])>=light(colors[ink])||contrast<900)continue;
        const distance=Math.sqrt(colors[i].reduce((sum,c,j)=>sum+(c-colors[ink][j])**2,0));
        const value=Math.abs(light(colors[i])-target)+distance*.03;
        if(value<score||(value===score&&palette[i].toLowerCase()<palette[best].toLowerCase())){score=value;best=i;}
    }
    if(!variety)return best;
    const t=variety/100,targetColor=colors[ink].map((c,j)=>colors[best][j]*(1-t)+c*.55*t);
    score=Infinity;
    for(let i=0;i<colors.length;i++){
        const contrast=colors[i].reduce((sum,c,j)=>sum+(c-colors[background][j])**2,0);
        if(i===background||light(colors[i])>=light(colors[ink])||contrast<900)continue;
        const value=colors[i].reduce((sum,c,j)=>sum+(c-targetColor[j])**2,0);
        if(value<score||(value===score&&palette[i].toLowerCase()<palette[best].toLowerCase())){score=value;best=i;}
    }
    return best;
}
export function drawTreeGroundLeaves(living,n,palette,density,background,paint){
    if(!density)return;
    const inks=new Map();
    for(const leaf of living.groundLeaves){
        if(leaf.shape%100>=density)continue;
        const state=groundTreeLeafState(leaf,living.clock);if(state.fade>=1)continue;
        const key=leaf.ink+'/'+(leaf.colorVariety??0);
        if(!inks.has(key))inks.set(key,darkGroundLeafInk(palette,leaf.ink,background,leaf.colorVariety??0));
        const pose=groundTreeLeafPose(leaf,n,living.clock);
        paintTreeLeaf(n,pose,pose.angle,leaf.shape,1,(x,y,u,v)=>{
            const hash=(Math.imul(Math.round(u*8)+leaf.seed,73856093)^Math.imul(Math.round(v*8),19349663))>>>0;
            if(state.fade>((hash^0x9e3779b9)>>>0)/0x100000000)return;
            paint(x,y,state.darkening>hash/0x100000000?inks.get(key):leaf.ink);
        },leaf.scale??1);
    }
}
