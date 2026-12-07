import {treeLifeAge} from './simulations/tree-season-time.js';
import {treeSeasonAt,seasonalLeafClock} from './simulations/tree-seasons.js';
import {treeLeafCycle} from './simulations/tree-leaf-cycle.js';
import {canopyLeafCycle,canopyLeafPose} from './simulations/tree-canopy.js';
import {canopyBladeCycle} from './simulations/tree-canopy-staggered.js';
import {treeFruitCycle} from './simulations/tree-orchard.js';
import {groundTreeLeafState} from './simulations/tree-leaf-ground.js';

// Read-only presentation samples. Nothing here is stored in artwork or recipes.
export function treeGrowthSeason(state,rules){
    const l=state?.living;
    if(!rules?.seasonsEnabled)return 'off';
    if(!l)return ['living-e','living-f','living-g','living-h'].includes(rules.mode)?'foundation':'off';
    if(l.version<12)return 'off';
    if(l.phase==='foundation')return 'foundation';
    return treeSeasonAt(l.seasonClock,l.seasonLength).name;
}
export function treeGrowthSummary(state,rules){
    if(!state)return null;
    const l=state.living,nodes=l?.nodes??[],density=rules.leafDensity??35;
    let trunk=0,branches=0,bend=0,budding=0,flowers=0,growing=0,ripe=0,ripeness=0;
    for(const node of nodes){const p=nodes[node.parent];if(p){const length=Math.hypot(node.x-p.x,node.y-p.y);if(node.order===0)trunk+=length;else branches+=length;}bend+=Math.abs(node.bend??0);}
    if(density>0)for(const leaf of l?.leaves??[]){
        if(l.version>=14){for(let slot=0;slot<7+leaf.seed%3;slot++){const pose=canopyLeafPose(l,leaf,state.n,slot,(rules.leafSize??145)/100);if(pose.seed%100>=density)continue;const phase=l.version>=15?canopyBladeCycle(leaf,slot):canopyLeafCycle(leaf,seasonalLeafClock(leaf,l.clock));if(phase.phase==='budding')budding++;}}
        else if(leaf.seed%100<density){if(l.version===9){if(l.clock-leaf.born<120)budding+=2;}else if(treeLeafCycle(leaf,seasonalLeafClock(leaf,l.clock)).phase==='budding')budding+=2;}
    }
    for(const fruit of l?.fruits??[]){const phase=treeFruitCycle(fruit);if(phase.phase==='flower'&&fruit.seed%100<(rules.flowerDensity??0))flowers++;if(fruit.seed%100>=(rules.fruitDensity??0))continue;if(phase.phase==='growing')growing++;if(phase.phase==='ripe'){ripe++;ripeness+=phase.progress;}}
    const fall=(l?.fallingLeaves??[]).filter(v=>density>0&&v.shape%100<density),ground=(l?.groundLeaves??[]).filter(v=>density>0&&v.shape%100<density);
    const fruits=(l?.fallenFruits??[]).filter(v=>v.seed%100<(rules.fruitDensity??0));
    const first=nodes[0],signature=first?[first.x,first.y,first.base].join('/'):'classic';
    return {steps:state.steps,clock:l?.clock??state.steps,version:l?.version??0,mode:rules.mode??'classic',signature,trunk,branches,bend,widths:nodes.map(v=>v.width),budding,flowers,growing,ripe,ripeness,
        buds:(l?.budSites??[]).map(v=>v.born),fall:fall.length,ground:new Set(ground.map(v=>v.seed+'/'+v.shape+'/'+v.born)),
        fruitFall:fruits.filter(v=>v.landedAt===undefined).length,fruitGround:new Set(fruits.filter(v=>v.landedAt!==undefined).map(v=>v.seed+'/'+v.born)),
        decay:ground.some(v=>{const p=groundTreeLeafState(v,l.clock);return p.darkening>0&&p.darkening<1||p.fade>0;})||fruits.some(v=>v.landedAt!==undefined&&treeLifeAge(v,l.clock,v.landedAt)>120),
        classicTips:(state.tips??[]).map(v=>[v.x,v.y,v.depth].join('/')).join(','),classicTrunk:!l&&(state.tips??[]).some(v=>v.depth===0),classicBranches:!l&&(state.tips??[]).some(v=>v.depth>0)};
}
export function treeGrowthEvents(previous,current){
    if(!previous||!current||current.steps<=previous.steps||current.clock<previous.clock||current.version!==previous.version&&previous.version!==0||current.mode!==previous.mode||previous.widths.length>0&&current.signature!==previous.signature)return [];
    const events=[],classicChanged=current.classicTips!==previous.classicTips;
    if(current.trunk>previous.trunk+.01||classicChanged&&current.classicTrunk)events.push('trunk');
    if(current.branches>previous.branches+.01||classicChanged&&current.classicBranches)events.push('branches');
    if(current.widths.length>=previous.widths.length&&previous.widths.some((v,i)=>current.widths[i]>v+1e-5))events.push('thickening');
    if(current.bend>previous.bend+.003)events.push('bending');
    if(current.buds.some(born=>born>previous.clock))events.push('buds');
    if(current.budding)events.push('leaves');
    if(current.flowers)events.push('flowers');
    if(current.growing)events.push('fruit_growth');
    if(current.ripe>previous.ripe||current.ripeness>previous.ripeness+.003)events.push('ripening');
    if(current.fall)events.push('leaf_fall');
    if([...current.ground].some(id=>!previous.ground.has(id)))events.push('leaf_ground');
    if(current.fruitFall)events.push('fruit_fall');
    if([...current.fruitGround].some(id=>!previous.fruitGround.has(id)))events.push('fruit_ground');
    if(current.decay)events.push('decay');
    return events;
}
export function createTreeGrowthDebug({host,getText,now=()=>performance.now()}){
    const panel=document.createElement('section');panel.id='treeGrowthDebug';panel.className='tree-growth-debug';panel.dir='auto';panel.hidden=true;panel.setAttribute('aria-live','off');panel.innerHTML='<div data-tree-debug-season></div><ol data-tree-debug-events></ol>';host.append(panel);
    const heading=panel.querySelector('[data-tree-debug-season]'),list=panel.querySelector('ol');
    list.addEventListener('animationend',event=>{if(event.animationName==='tree-growth-debug-fade'&&event.target.parentElement===list)event.target.remove();});
    const message=(keys,season)=>keys.map(key=>key==='season'?getText('tree_debug_season_'+season):getText('tree_debug_'+key)).join(' · ');
    let previous=null,lastSample=-Infinity,lastPublish=-Infinity,season=null,wasActive=false,lastText='',pending=new Set();
    function clear(){panel.hidden=true;list.replaceChildren();previous=null;pending.clear();season=null;wasActive=false;lastSample=lastPublish=-Infinity;lastText='';}
    function update({enabled,active,state,rules,playing}){
        if(!enabled||!active){if(wasActive)clear();return;}
        const time=now();panel.hidden=false;const label=getText('tree_growth_debug');
        if(panel.getAttribute('aria-label')!==label){panel.setAttribute('aria-label',label);for(const row of list.children)row.textContent=message(row.dataset.events.split(' '),row.dataset.season);}
        const currentSeason=treeGrowthSeason(state,rules),title=getText('tree_debug_season_'+currentSeason)+(playing?'':' · '+getText('tree_debug_paused'));
        if(heading.textContent!==title)heading.textContent=title;
        const changedSeason=wasActive&&season!==currentSeason;season=currentSeason;
        if(changedSeason){pending.add('season');lastPublish=-Infinity;}
        const steps=state?.steps??0;
        if(previous&&(steps<previous.steps||(rules.mode??'classic')!==previous.mode)){previous=null;list.replaceChildren();pending.clear();lastSample=-Infinity;lastText='';}
        if(!wasActive||!playing||time-lastSample>=300){
            const current=treeGrowthSummary(state,rules),rewound=previous&&current&&(current.steps<previous.steps||current.clock<previous.clock||current.mode!==previous.mode||previous.widths.length>0&&current.signature!==previous.signature);
            if(rewound){list.replaceChildren();pending.clear();lastText='';}
            for(const event of treeGrowthEvents(previous,current))pending.add(event);
            previous=current;lastSample=time;
        }
        if(!wasActive){pending.add('enabled');lastPublish=-Infinity;}wasActive=true;
        if(pending.size&&time-lastPublish>=1200){
            const keys=[...pending].slice(0,3);for(const key of keys)pending.delete(key);
            const text=message(keys,currentSeason);
            if(text!==lastText||time-lastPublish>=4000){const row=document.createElement('li');row.textContent=text;row.dataset.events=keys.join(' ');row.dataset.season=currentSeason;list.prepend(row);while(list.children.length>2)list.lastElementChild.remove();lastText=text;lastPublish=time;}
        }
    }
    return {update,clear,element:panel};
}
