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
    return {steps:state.steps,clock:l?.clock??state.steps,version:l?.version??0,mode:rules.mode??'classic',signature,trunk,branches,bend,widths:nodes.map(v=>v.width),bends:nodes.map(v=>v.bend??0),budding,flowers,growing,ripe,ripeness,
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
    if(current.bends.length>=previous.bends.length&&previous.bends.reduce((sum,bend,i)=>sum+Math.abs(current.bends[i]-bend),0)>.003)events.push('bending');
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
// One dominant, currently visible activity replaces the previous event backlog.
export function treeGrowthActivity(previous,current,events=new Set(treeGrowthEvents(previous,current))){
    if(!current)return 'ready';
    if(current.fall||current.fruitFall)return 'shedding';
    if(current.growing||current.ripe)return 'fruiting';
    if(current.flowers)return 'flowering';
    if(current.budding)return 'canopy';
    if(events.has('trunk')||events.has('branches')||events.has('buds'))return 'growing';
    if(events.has('thickening')&&events.has('bending'))return 'shaping';
    if(events.has('thickening'))return 'thickening';
    if(events.has('bending'))return 'bending';
    if(current.decay)return 'decay';
    return current.steps?'quiet':'ready';
}
// Keep structural changes visible alongside one short foliage/lifecycle summary.
export function treeGrowthActivities(previous,current){
    const events=new Set(treeGrowthEvents(previous,current)),primary=treeGrowthActivity(previous,current,events);
    const structure=events.has('thickening')?(events.has('bending')?'shaping':'thickening'):events.has('bending')?'bending':null;
    return structure?[structure,...(['shaping','thickening','bending'].includes(primary)?[]:[primary])]:[primary];
}
export function createTreeGrowthDebug({host,getText,now=()=>performance.now()}){
    const panel=document.createElement('section');panel.id='treeGrowthDebug';panel.className='tree-growth-debug';panel.dir='auto';panel.hidden=true;panel.setAttribute('aria-live','off');
    const lines=['season','generation','activity'].map(name=>{const line=document.createElement('div');line.dataset.treeDebugLine=name;panel.append(line);return line;});host.append(panel);
    let previous=null,lastSample=-Infinity,season=null,wasActive=false,wasPlaying=false,activities=['ready'],sampledMode=null;
    function clear(){panel.hidden=true;for(const line of lines)line.textContent='';previous=null;season=null;wasActive=false;lastSample=-Infinity;activities=['ready'];sampledMode=null;}
    function update({enabled,active,state,rules,playing}){
        if(!enabled||!active){if(wasActive)clear();return;}
        const time=now(),currentSeason=treeGrowthSeason(state,rules),steps=state?.steps??0,mode=rules.mode??'classic';
        const label=getText('tree_growth_debug'),languageChanged=panel.getAttribute('aria-label')!==label;
        const changed=!wasActive||currentSeason!==season||playing!==wasPlaying||mode!==sampledMode;
        let sampled=false;
        const rewound=previous&&steps<previous.steps;
        if(!wasActive||currentSeason!==season||mode!==sampledMode||rewound||steps!==previous?.steps&&(!playing||time-lastSample>=300)){
            const current=treeGrowthSummary(state,rules);
            activities=treeGrowthActivities(rewound||mode!==sampledMode?null:previous,current);
            previous=current;lastSample=time;sampledMode=mode;sampled=true;
        }
        // Counter and activity share the same small update budget (at most ~3 Hz).
        if(changed||sampled||languageChanged){
            const text=[getText('tree_debug_season_'+currentSeason),getText('tree_debug_generation')+' '+steps+(playing?'':' ('+getText('tree_debug_paused')+')'),activities.map(activity=>getText('tree_debug_activity_'+activity)).join(' · ')];
            for(let i=0;i<lines.length;i++)if(lines[i].textContent!==text[i])lines[i].textContent=text[i];
        }
        if(panel.hidden)panel.hidden=false;
        if(languageChanged)panel.setAttribute('aria-label',label);
        season=currentSeason;wasPlaying=playing;wasActive=true;
    }
    return {update,clear,element:panel};
}
