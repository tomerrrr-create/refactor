import {validateTreeLifeAge} from './tree-season-time.js';
import {MAX_H_FALLING,MAX_H_PARTICLES,updateStaggeredTreeCanopy,drawStaggeredTreeCanopy,validateStaggeredTreeCanopy} from './tree-canopy-staggered.js';
import {MAX_CANOPY_SITES,MAX_CANOPY_FALLING,MAX_CANOPY_GROUND,updateTreeCanopy,drawTreeCanopy} from './tree-canopy.js';
import {updateTreeOrchard,drawTreeOrchard,validateTreeOrchard} from './tree-orchard.js';
import {balancedTreeWidths} from './tree-thickening.js';
import {advanceTreeSeasons} from './tree-seasons.js';
import {MAX_GROUND_TREE_LEAVES} from './tree-leaf-ground.js';
import {MAX_FALLING_TREE_LEAVES,updateTreeLeafCycle,drawCyclingTreeLeaves} from './tree-leaf-cycle.js';
import {MAX_TREE_LEAF_CLUSTERS,updateTreeLeaves,drawTreeLeaves,treeLeafBackground} from './tree-leaves.js';
import {createTreeSpace} from './tree-space.js';
import {treeLivingVersion} from '../tree-settings.js';
import {runTreeGrowth} from './tree-growth.js';
import {createTreeLayer,bendTree,compactTree} from './tree-bending.js';
import {observeTreeAging,advanceTreeAging,restoreTreeAging} from './tree-aging.js';
export const MAX_TREE_NODES=8192;
export function restoreLivingTree(value,n){
    const validColorVariety=leaf=>(leaf.colorVariety===undefined||(Number.isInteger(leaf.colorVariety)&&leaf.colorVariety>=0&&leaf.colorVariety<=100))&&(leaf.scale===undefined||(Number.isFinite(leaf.scale)&&leaf.scale>=.5&&leaf.scale<=2));
    if(!value||![1,2,3,4,5,6,7,8,9,10,11,12,13,14,15].includes(value.version)||!['foundation','renewal'].includes(value.phase)||
       !Number.isSafeInteger(value.clock)||value.clock<0||!Number.isSafeInteger(value.thickenCursor)||value.thickenCursor<0||
       !Array.isArray(value.nodes)||value.nodes.length>MAX_TREE_NODES||value.nodes.some((v,i)=>
         ![v.x,v.y,v.width,v.base].every(Number.isFinite)||(value.version>=6?Math.abs(v.x)>n*16384||Math.abs(v.y)>n*16384:v.x<0||v.y<0||v.x>=n||v.y>=n)||v.width<=0||v.width>64||v.base<=0||v.base>64||
         (v.agingFork!==undefined&&(!value.aging||value.version!==15||typeof v.agingFork!=='boolean'))||
         (v.senescenceAge!==undefined&&(!value.aging||value.version!==15||!Number.isInteger(v.senescenceAge)||v.senescenceAge<0||v.senescenceAge>1200))||
         (v.retirement!==undefined&&(!value.aging||value.version!==15||!Number.isInteger(v.retirement)||v.retirement<0||v.retirement>=600))||
         !Number.isInteger(v.parent)||v.parent< -1||v.parent>=i))throw Error('Invalid living Tree structure');
    if(value.version>=2){
        if(!Number.isSafeInteger(value.woodCursor)||value.woodCursor<0)throw Error('Invalid Tree wood cursor');
        for(const [i,node] of value.nodes.entries()){
            if(!Number.isInteger(node.order)||node.order<0||node.order>7||!Number.isInteger(node.root)||node.root<0||node.root>i||
               !Number.isSafeInteger(node.born)||node.born<0||node.born>value.clock)throw Error('Invalid Tree branch metadata');
            const parent=value.nodes[node.parent];
            if(parent?(node.root!==parent.root||node.order<parent.order):(node.order!==0||node.root!==i))throw Error('Invalid Tree branch ancestry');
        }
    }
    if(value.version>=3){
        if(typeof value.hasBent!=='boolean'||!Array.isArray(value.palette)||!value.palette.length||value.palette.length>1024||value.palette.some(c=>typeof c!=='string'||!/^#[0-9a-f]{6}$/i.test(c))||
           !Array.isArray(value.owned)||value.owned.length>n*n||!Array.isArray(value.pinned)||value.pinned.length>n*n)throw Error('Invalid Tree bending layer');
        const validIndex=i=>Number.isInteger(i)&&i>=0&&i<n*n;
        if(new Set(value.pinned).size!==value.pinned.length||value.pinned.some(i=>!validIndex(i))||
           new Set(value.owned.map(e=>e?.[0])).size!==value.owned.length||value.owned.some(e=>!Array.isArray(e)||e.length!==5||!validIndex(e[0])||e.slice(1).some(k=>!Number.isFinite(k)||k<0||k>=value.palette.length)))throw Error('Invalid Tree bending pixels');
        for(const node of value.nodes)if(![node.px,node.py,node.bend].every(Number.isFinite)||Math.abs(node.px)>n*16384||Math.abs(node.py)>n*16384||Math.abs(node.bend)>1.5||!Number.isInteger(node.ink)||node.ink<0||node.ink>=value.palette.length)throw Error('Invalid Tree branch pose');
    }
    if(value.version>=5&&(!Array.isArray(value.budSites)||value.budSites.length>64||value.budSites.some(site=>
        !site||![site.x,site.y].every(Number.isFinite)||(value.version>=6?Math.abs(site.x)>n*16384||Math.abs(site.y)>n*16384:site.x<0||site.x>=n||site.y<0||site.y>=n)||
        (value.version>=6&&(!Number.isInteger(site.node)||site.node<0||site.node>=value.nodes.length))||
        !Number.isSafeInteger(site.born)||site.born<0||site.born>value.clock)))throw Error('Invalid Tree bud sites');
    if(value.version>=9&&(!Array.isArray(value.leaves)||value.leaves.length>(value.version>=14?MAX_CANOPY_SITES:MAX_TREE_LEAF_CLUSTERS)||new Set(value.leaves.map(leaf=>leaf?.node)).size!==value.leaves.length||value.leaves.some(leaf=>!leaf||!Number.isInteger(leaf.node)||leaf.node<0||leaf.node>=value.nodes.length||!value.nodes[leaf.node].order||!Number.isSafeInteger(leaf.born)||leaf.born<0||leaf.born>value.clock||!Number.isInteger(leaf.seed)||leaf.seed<0||leaf.seed>0xffffffff||(value.version>=12&&leaf.seasonOffset!==undefined&&(!Number.isFinite(leaf.seasonOffset)||Math.abs(leaf.seasonOffset)>value.clock*24+10000||value.clock-leaf.born+leaf.seasonOffset< -1e-7)))))throw Error('Invalid Tree leaves');
    if(value.version>=10&&(!Array.isArray(value.fallingLeaves)||value.fallingLeaves.length>(value.version>=15?MAX_H_FALLING:value.version>=14?MAX_CANOPY_FALLING:MAX_FALLING_TREE_LEAVES)||value.fallingLeaves.some(leaf=>!leaf||![leaf.x,leaf.y,leaf.angle].every(Number.isFinite)||Math.abs(leaf.x)>n*16384||Math.abs(leaf.y)>n*16384||Math.abs(leaf.angle)>Math.PI*2||!Number.isSafeInteger(leaf.born)||leaf.born<0||leaf.born>value.clock||![leaf.seed,leaf.shape].every(seed=>Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff)||!Number.isInteger(leaf.ink)||leaf.ink<0||leaf.ink>=value.palette.length||!validColorVariety(leaf))))throw Error('Invalid falling Tree leaves');
    if(value.version>=11&&(!Array.isArray(value.groundLeaves)||value.groundLeaves.length>(value.version>=15?MAX_H_PARTICLES:value.version>=14?MAX_CANOPY_GROUND:MAX_GROUND_TREE_LEAVES)||value.groundLeaves.some(leaf=>!leaf||![leaf.x,leaf.y,leaf.angle].every(Number.isFinite)||leaf.x<0||leaf.x>=n||leaf.y<0||leaf.y>=n||Math.abs(leaf.angle)>Math.PI||!Number.isSafeInteger(leaf.born)||leaf.born<0||leaf.born>value.clock||![leaf.seed,leaf.shape].every(seed=>Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff)||!Number.isInteger(leaf.ink)||leaf.ink<0||leaf.ink>=value.palette.length||!validColorVariety(leaf))))throw Error('Invalid ground Tree leaves');
    if(value.version>=12&&(!Number.isInteger(value.seasonLength)||value.seasonLength<300||value.seasonLength>3000||value.seasonLength%100||!Number.isInteger(value.seasonClock)||value.seasonClock<0||value.seasonClock>=value.seasonLength*4))throw Error('Invalid Tree season clock');
    for(const particle of [...(value.leaves??[]),...(value.fallingLeaves??[]),...(value.groundLeaves??[])])validateTreeLifeAge(particle,value.clock);
    if(value.version>=14)validateTreeOrchard(value,n);
    if(value.version>=15)validateStaggeredTreeCanopy(value);
    const aging=restoreTreeAging(value);
    return {...value,...(aging?{aging}:{}),...(value.version>=14?{fruits:value.fruits.map(fruit=>({...fruit})),fallenFruits:value.fallenFruits.map(fruit=>({...fruit}))}:{}),...(value.version>=11?{groundLeaves:value.groundLeaves.map(leaf=>({...leaf}))}:{}),...(value.version>=10?{fallingLeaves:value.fallingLeaves.map(leaf=>({...leaf}))}:{}),...(value.version>=9?{leaves:value.leaves.map(leaf=>({...leaf,...(value.version>=15?{blades:leaf.blades.map(blade=>({...blade}))}:{})}))}:{}),nodes:value.nodes.map(node=>({...node})),...(value.version>=3?{palette:[...value.palette],owned:value.owned.map(e=>[...e]),pinned:[...value.pinned]}:{}),...(value.version>=5?{budSites:value.budSites.map(site=>({...site}))}:{})};
}
export function runLivingTreeGrowth(context,state){
    const {n,treeRules:rules,currentPalette,treeBrush}=context;
    const version=treeLivingVersion(rules.mode);
    const living=state.living??{version,phase:'foundation',clock:0,thickenCursor:0,woodCursor:0,nodes:[],hasBent:false,palette:[...currentPalette],owned:[],pinned:[],...(version>=5?{budSites:[]}:{}),...(version>=9?{leaves:[]}:{}),...(version>=10?{fallingLeaves:[]}:{}),...(version>=11?{groundLeaves:[]}:{}),...(version>=12?{seasonClock:0,seasonLength:rules.seasonLength??1200}:{}),...(version>=14?{canopyCursor:0,fruits:[],fallenFruits:[]}:{}),...(version>=15?{sheddingCursor:0}:{})};
    if(rules.seasonsEnabled&&living.version>=8&&living.version<12){
        // An explicit human/recorded opt-in adopts seasons; old files with
        // the default Off retain their exact recorded engine.
        living.version=12;living.leaves??=[];living.fallingLeaves??=[];living.groundLeaves??=[];living.seasonClock=0;living.seasonLength=rules.seasonLength??1200;
    }
    state.living=living;
    const layer=living.version>=3?createTreeLayer(context,living):null;
    // A new tree first has time to mature visibly. Old recordings retain
    // their earlier onset; once moving, a tree can still ease back at 0%.
    const mature=living.version<4||(living.clock>=rules.bendingDelay&&living.nodes.some(node=>
        node.width>node.base*1.05||(node.born>0&&living.clock-node.born>=rules.bendingDelay)));
    const woodProjecting=living.version>=3&&living.phase==='renewal'&&((rules.bending>0&&mature)||living.hasBent);
    const foliageProjecting=living.version>=9&&living.phase==='renewal'&&((rules.leafDensity??35)>0||living.leaves.length>0||(living.fallingLeaves?.length??0)>0||(living.groundLeaves?.length??0)>0||(living.version>=14&&(rules.flowerDensity>0||rules.fruitDensity>0||living.fallenFruits.length>0)));
    const projecting=woodProjecting||foliageProjecting||living.aging?.started;
    if(projecting){if(woodProjecting)living.hasBent=true;context={...context,currentBoardState:layer.erase()};}
    const leafBackground=foliageProjecting?treeLeafBackground(context.currentBoardState,currentPalette.length):0;
    if(living.version>=3)compactTree(living,state.tips);
    const append=(tip,parent=-1)=>{
        if(living.nodes.length===MAX_TREE_NODES)return parent;
        const id=living.nodes.length,ancestor=living.nodes[parent];
        living.nodes.push({x:tip.x,y:tip.y,width:tip.width,base:tip.width,parent,
            ...(living.version>=3?{px:tip.x,py:tip.y,bend:ancestor?.bend??0,ink:treeBrush.rainbow?((Math.imul(id+1,2654435761)>>>0)%currentPalette.length):Math.max(0,currentPalette.indexOf(treeBrush.color))}:{}),
            ...(living.aging&&tip.bud&&tip.age===1?{agingFork:true}:{}),
            ...(living.version>=2?{order:ancestor?Math.max(ancestor.order,tip.depth):0,root:ancestor?ancestor.root:id,born:living.clock}:{})});return id;
    };
    const posed=living.version>=6,adaptive=living.version>=8;
    let space;const growthSpace=()=>space??=createTreeSpace(living,n,context.currentBoardState);
    const point=node=>posed?{x:node.px,y:node.py}:node;
    const clamp=angle=>Math.max(-Math.PI+.12,Math.min(-.12,angle));
    const upward=angle=>{
        const wrapped=Math.atan2(Math.sin(angle),Math.cos(angle));
        return wrapped>0?(Math.cos(wrapped)<0?-Math.PI+.12:-.12):clamp(wrapped);
    };
    const sitePoint=site=>posed?point(living.nodes[site.node]):site;
    const tipPoint=tip=>posed&&living.nodes[tip.node]?point(living.nodes[tip.node]):tip;
    const rotation=tip=>living.nodes[tip.node]?.bend??0;
    const projectStep=(tip,x,y)=>{
        const parent=living.nodes[tip.node];if(!parent)return {x,y};
        const dx=x-parent.x,dy=y-parent.y,c=Math.cos(parent.bend),s=Math.sin(parent.bend);
        return {x:parent.px+dx*c-dy*s,y:parent.py+dx*s+dy*c};
    };
    const clearCell=({x,y})=>x>=0&&y>=0&&x<=n-1&&y<=n-1&&!context.currentBoardState[Math.round(y)*n+Math.round(x)].isGold;
    const traced={...context,suppressPaint:projecting,
        growthStyle:living.version===7?'leader':undefined,
        constrainAngle:posed?(tip,angle)=>(tip.bud||living.version===7)?upward(angle+rotation(tip))-rotation(tip):clamp(angle):undefined,
        canAdvance:posed?(tip,x,y)=>{const next=(tip.bud||living.version===7)?projectStep(tip,x,y):{x,y};return clearCell(next)&&(!adaptive||!tip.bud||growthSpace().allowed(tipPoint(tip),next,tip.width));}:undefined,
        // A renewed limb must be able to support both daughter tips. Thin
        // shoots keep extending instead of immediately splitting below .45.
        canBranch:adaptive?(living.aging?tip=>!tip.rejuvenated||tip.width*Math.sqrt(.42)*.94>=.5:undefined):living.version===7?tip=>tip.width*Math.sqrt(.16)*.94>=.5:living.version>=5?tip=>!tip.bud||tip.width*Math.sqrt(.42)*.94>=.5:undefined,onPaint:layer?.capture,onRoot:tip=>append(tip),onSegment:(before,after)=>{if(before.rejuvenated&&before.age===0&&living.aging)living.aging.renewed++;return append(after,before.node??-1);}};
    if(living.phase==='foundation'){
        const result=runTreeGrowth(traced,state);
        if(!state.tips.length&&state.roots>0)living.phase='renewal';
        layer?.finish();return result;
    }
    living.clock++;
    const season=advanceTreeSeasons(living,rules);
    if(living.version>=5)living.budSites=living.budSites.filter(site=>living.clock-site.born<600);
    const random=()=>{let x=state.random;x^=x<<13;x^=x>>>17;x^=x<<5;state.random=x>>>0;return state.random/0x100000000;};
    // Renew buds along retained branches, including when every old tip stopped.
    const baseInterval=Math.max(10,Math.round(60-rules.renewal*.5));
    const interval=season?Math.max(6,Math.round(baseInterval/season.growth)):baseInterval;
    if(rules.renewal>0&&living.clock%interval===0&&state.tips.length<32){
        for(let attempt=0;attempt<12&&living.nodes.length;attempt++){
            const nodeIndex=Math.floor(random()*living.nodes.length),node=living.nodes[nodeIndex];
            if(living.version>=2&&node.order===0||node.retirement!==undefined)continue;
            const modern=living.version>=5&&!adaptive;
            const spacing=Math.max(3,n*.055),position=point(node);
            if(modern&&(node.width<1.8||living.clock-node.born<80||
                living.budSites.some(site=>Math.hypot(sitePoint(site).x-position.x,sitePoint(site).y-position.y)<spacing)||
                state.tips.some(tip=>Math.hypot(tipPoint(tip).x-position.x,tipPoint(tip).y-position.y)<spacing*.6)))continue;
            if(position.y<2||(posed&&position.y>n-2)||position.x<1||position.x>n-2||context.currentBoardState[Math.round(position.y)*n+Math.round(position.x)].isGold)continue;
            const parent=living.nodes[node.parent],parentPoint=parent&&point(parent),heading=parent?Math.atan2(position.y-parentPoint.y,position.x-parentPoint.x):-Math.PI/2;
            const proposed=heading+(random()<.5?-1:1)*(.45+random()*.6);
            let worldAngle=posed?upward(proposed):clamp(proposed),freeDistance=0;
            if(adaptive){
                const index=growthSpace(),radius=Math.max(4,n*.045);
                if(index.density(position,radius)>.46||living.budSites.some(site=>Math.hypot(sitePoint(site).x-position.x,sitePoint(site).y-position.y)<Math.max(3,n*.045)))continue;
                const width=Math.max(.65,Math.min(node.width*.45,living.nodes[node.root].base*.22));
                let best=-Infinity;
                for(const offset of [0,-.25,.25,-.5,.5]){
                    const candidate=upward(proposed+offset),path=index.corridor(position,candidate,Math.max(12,n*.3*Math.sqrt(rules.lengthBudget/160)),width);
                    if(path.open<Math.max(4,n*.025))continue;
                    const score=path.open-Math.abs(offset)*3;
                    if(score>best){best=score;worldAngle=candidate;freeDistance=path.distance;}
                }
                if(!freeDistance)continue;
            }
            const angle=posed?worldAngle-node.bend:worldAngle;
            const segment=modern?Math.max(6,n*(.085+.04*rules.branchInterval/40)):Math.max(2,n*(.035+.04*rules.branchInterval/40));
            if(adaptive){living.budSites.push({x:node.x,y:node.y,born:living.clock,node:nodeIndex});living.budSites=living.budSites.slice(-64);}
            if(modern){
                // Leave enough clear space to establish a visible lateral limb.
                const x=position.x+Math.cos(posed?worldAngle:angle)*segment,y=position.y+Math.sin(posed?worldAngle:angle)*segment;
                if(x<1||y<1||x>n-2||y>n-2||context.currentBoardState[Math.round(y)*n+Math.round(x)].isGold||
                   living.nodes.some(other=>Math.hypot(point(other).x-x,point(other).y-y)<Math.max(1.5,other.width/2+.8)))continue;
                living.budSites.push({x:node.x,y:node.y,born:living.clock,...(posed?{node:nodeIndex}:{})});
                living.budSites=living.budSites.slice(-64);
            }
            state.tips.push({x:node.x,y:node.y,angle,age:0,node:nodeIndex,...((modern||adaptive)?{bud:true}:{}),width:modern?Math.max(1.15,Math.min(node.width*.65,living.nodes[node.root].base*.28)):living.version===1?Math.max(.65,node.width*.6):Math.max(.65,Math.min(node.width*.45,living.nodes[node.root].base*.22)),
                budget:modern?Math.max(12,n*(.28+random()*.14)*Math.sqrt(rules.lengthBudget/160)):Math.max(5,n*(.12+random()*.12)*Math.sqrt(rules.lengthBudget/160)),segment,remaining:segment,depth:0});
            if(adaptive){const tip=state.tips.at(-1),extension=tip.width>=1.05?1.35:1;tip.budget=Math.min(tip.budget*extension,Math.max(0,freeDistance-.8));}
            break;
        }
    }
    const result=runTreeGrowth(traced,state);
    let board=result.nextBoardState;
    // Thicken only after the original silhouette is complete. This leaves the
    // entire foundation, including its random sequence, identical to Classic.
    if(rules.thickening>0&&living.nodes.length){
        const line=Math.max(0,currentPalette.indexOf(treeBrush.color));
        const selected=[];
        if(living.version===1){
            for(let i=0;i<Math.min(32,living.nodes.length);i++)selected.push(living.thickenCursor++%living.nodes.length);
        }else{
            // Give the trunk and first-order limbs a dedicated budget. New
            // twigs cannot delay visible growth of the tree's supporting wood.
            const wood=[],twigs=[];
            living.nodes.forEach((node,i)=>(node.order<=1?wood:twigs).push(i));
            for(let i=0;i<Math.min(64,wood.length);i++)selected.push(wood[living.woodCursor++%wood.length]);
            for(let i=0;i<Math.min(16,twigs.length);i++)selected.push(twigs[living.thickenCursor++%twigs.length]);
        }
        const balanced=living.version>=13?balancedTreeWidths(living,n,rules.thickening):null;
        for(const index of selected){
            const node=living.nodes[index];let width;
            if(balanced)width=Math.max(node.width,balanced[index]);
            else if(living.version===1){
                const target=Math.min(64,node.base*(1+.9*rules.thickening/100));
                width=Math.min(target,node.width+.035+.1*rules.thickening/100);
            }else{
                const age=living.clock-node.born,root=living.nodes[node.root];
                const maturity=n*.018*(Math.sqrt(1+age*rules.thickening/2500)-1);
                const support=Math.pow(node.base/root.base,.7)*Math.pow(.7,node.order);
                const limit=Math.max(node.base,Math.min(64,n*.18));
                width=Math.max(node.width,Math.min(limit,node.base+maturity*support));
            }
            if(width<=node.width)continue;
            node.width=width;
            if(living.version>=3)node.ink=treeBrush.rainbow?((Math.imul(index+1,2654435761)>>>0)%currentPalette.length):line;
            if(projecting&&(woodProjecting||!treeBrush.rainbow))continue;
            const radius=Math.max(.55,width/2);
            for(let y=Math.max(0,Math.ceil(node.y-radius));y<=Math.min(n-1,Math.floor(node.y+radius));y++)
                for(let x=Math.max(0,Math.ceil(node.x-radius));x<=Math.min(n-1,Math.floor(node.x+radius));x++){
                    const at=y*n+x;if((x-node.x)**2+(y-node.y)**2>radius**2+.25||board[at].isGold)continue;
                    const color=treeBrush.rainbow?Math.floor(random()*currentPalette.length):line;
                    if(projecting)continue;
                    layer?.capture(at,board[at],color);
                    if(board[at].k===color&&board[at].v===color)continue;
                    if(board===context.currentBoardState||board===result.nextBoardState)board=board.slice();
                    board[at]={...board[at],k:color,v:color};
                }
        }
    }
    advanceTreeAging(living,state,n,rules,board);
    if(projecting){
        bendTree(living,n,woodProjecting?rules.bending:0,rules.bendingDelay);
        if(living.version>=15){updateStaggeredTreeCanopy(living,n,rules,currentPalette,leafBackground,season);updateTreeOrchard(living,n,rules,currentPalette,leafBackground,season);}
        else if(living.version>=14){updateTreeCanopy(living,n,rules,currentPalette,leafBackground,season);updateTreeOrchard(living,n,rules,currentPalette,leafBackground,season);}
        else if(living.version>=10)updateTreeLeafCycle(living,n,rules.leafDensity??35,currentPalette,leafBackground,season,rules.leafColorVariety??0,rules.leafColorVersion??0);
        else if(living.version>=9)updateTreeLeaves(living,n,rules.leafDensity??35);
        board=layer.render(living.version>=15?(paint)=>{drawStaggeredTreeCanopy(living,n,rules,currentPalette,leafBackground,paint);drawTreeOrchard(living,n,rules,currentPalette,leafBackground,paint);}:living.version>=14?(paint)=>{drawTreeCanopy(living,n,rules,currentPalette,leafBackground,paint);drawTreeOrchard(living,n,rules,currentPalette,leafBackground,paint);}:living.version>=10?(paint)=>drawCyclingTreeLeaves(living,n,currentPalette,rules.leafDensity??35,leafBackground,paint,rules.leafColorVariety??0,rules.leafColorVersion??0):living.version>=9?(paint,underlay)=>drawTreeLeaves(living,n,currentPalette,underlay,rules.leafDensity??35,paint,leafBackground,rules.leafColorVariety??0):undefined);
    }
    observeTreeAging(living,rules);
    layer?.finish();
    return {...result,nextBoardState:board};
}
