import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createTreeState,runTreeGeneration,restoreTreeState} from '../js/simulations/tree.js';
import {DEFAULT_TREE_RULES,treeModeRules,updateTreePreferences} from '../js/tree-settings.js';
import {defaultWorkspaceSettings,serializeWorkspaceSettings,deserializeWorkspaceSettings} from '../js/workspace-settings.js';
import {canopyLeafPose} from '../js/simulations/tree-canopy.js';
import {canopyBladeCycle,updateStaggeredTreeCanopy,drawStaggeredTreeCanopy,MAX_H_RELEASE,MAX_H_FALLING} from '../js/simulations/tree-canopy-staggered.js';
import {groundTreeLeafState} from '../js/simulations/tree-leaf-ground.js';
const palette=['#101815','#9b6a45','#426b35','#86d669','#ce3b55','#edce64','#aa69ca','#e5d9b8'],brush={color:palette[1],rainbow:false},hDefaults=treeModeRules(DEFAULT_TREE_RULES,'living-h'),gRules=treeModeRules(DEFAULT_TREE_RULES,'living-g');
// Isolate the original staggered-canopy behavior from optional wood aging.
const {agingEnabled,...rules}=hDefaults;
const fresh=(seed=1234)=>({n:81,state:createTreeState(81,seed),board:Array.from({length:81*81},()=>({k:0,v:0,isGold:false}))});
function advance(scene,count,tuning=rules,colors=palette){let {n,state,board}=scene;for(let i=0;i<count;i++){const r=runTreeGeneration({n,currentBoardState:board,currentPalette:colors},state,tuning,brush);state=r.nextTreeState;board=r.nextBoardState;}return {n,state,board};}
test('H has a 4% trunk, enabled aging and independent profile preferences',()=>{
 assert.equal(hDefaults.agingEnabled,true);
 assert.equal(rules.trunkWidth,4);
 assert.deepEqual({...rules,mode:'living-g',trunkWidth:gRules.trunkWidth},gRules);
 let prefs=updateTreePreferences(DEFAULT_TREE_RULES,{...gRules,leafSize:180,fruitDensity:77});const g=treeModeRules(prefs,'living-g');prefs=updateTreePreferences(prefs,{...rules,leafDensity:65,fruitDensity:20});assert.deepEqual(treeModeRules(prefs,'living-g'),g);assert.equal(treeModeRules(prefs).mode,'living-h');assert.equal(treeModeRules(prefs).fruitDensity,20);assert(!Object.hasOwn(prefs.lushH,'mode'));
 const settings=defaultWorkspaceSettings();settings.rules.tree=prefs;assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).rules.tree,prefs);
});
test('G keeps its exact pre-H autumn pixels and runtime',()=>{
 const {state,board}=advance(fresh(),3000,gRules);assert.equal(createHash('sha256').update(JSON.stringify({state,board})).digest('hex'),'f15274d990b9260dde8ec02838995b84d9805f2e85de32d8045b81fc7d9ce6c2');
});
test('H staggers individual blades and never evicts visible air or ground leaves',()=>{
 let scene=fresh(),groundPeak=0,emitted=0;const clusterTimes=new Map();let resting=0,spring=0;
 const id=v=>v.seed+':'+v.shape;
 for(let step=1;step<=5300;step++){
  const old=scene.state.living,air=old?.fallingLeaves.map(v=>({...v}))??[],ground=old?.groundLeaves.map(v=>({...v}))??[];
  scene=advance(scene,1);const l=scene.state.living,nextAir=new Set(l.fallingLeaves.map(id)),nextGround=new Set(l.groundLeaves.map(id));
  for(const v of air)assert(nextAir.has(id(v))||nextGround.has(id(v))||l.clock-v.born>720,'air leaves must land or leave their flight lifetime');
  for(const v of ground)if(!nextGround.has(id(v)))assert(l.clock-v.born>=groundTreeLeafState(v,l.clock).life||groundTreeLeafState(v,l.clock).fade>=1,'ground leaves must finish fading before removal');
  const born=l.fallingLeaves.filter(v=>v.born===l.clock);assert(born.length<=MAX_H_RELEASE);emitted+=born.length;groundPeak=Math.max(groundPeak,l.groundLeaves.length);
  if(born.length){const origins=new Map();for(const leaf of l.leaves)for(let slot=0;slot<leaf.blades.length;slot++)origins.set(canopyLeafPose(l,leaf,scene.n,slot,1).seed,leaf.seed);for(const v of born){const key=origins.get(v.shape);if(!clusterTimes.has(key))clusterTimes.set(key,new Set());clusterTimes.get(key).add(l.clock);}}
  if(step===4200)resting=l.leaves.filter(leaf=>leaf.blades.some((_,slot)=>canopyBladeCycle(leaf,slot).phase!=='rest')).length;
  if(step===5300)spring=l.leaves.filter(leaf=>leaf.blades.some((_,slot)=>canopyBladeCycle(leaf,slot).phase!=='rest')).length;
 }
 assert(emitted>500);assert(groundPeak>162,'overflow is allowed to fade instead of being sliced');assert([...clusterTimes.values()].filter(times=>times.size>2).length>50);assert(spring>resting);restoreTreeState(JSON.parse(JSON.stringify(scene.state)));
});
test('H checkpoints deeply clone individual clocks and resume exactly mid-fall with sorting/protection',()=>{
 const grown=advance(fresh(),2800),copy=restoreTreeState(JSON.parse(JSON.stringify(grown.state)));const comparison=advance(fresh(),2800,{...gRules,trunkWidth:rules.trunkWidth});assert.deepEqual(grown.state.living.nodes,comparison.state.living.nodes);assert.deepEqual(grown.state.living.fruits,comparison.state.living.fruits);assert.equal(grown.state.random,comparison.state.random);assert(grown.state.living.fallingLeaves.length>0);assert.notEqual(copy.living.leaves[0].blades[0],grown.state.living.leaves[0].blades[0]);assert.deepEqual(advance({...structuredClone(grown),state:copy},80),advance(grown,80));
 const reversed=[...palette].reverse(),sorted={...structuredClone(grown),board:grown.board.map(t=>({...t,k:palette.length-1-t.k,v:palette.length-1-t.v}))};assert.deepEqual(advance(grown,1).board.map(t=>palette[t.k]),advance(sorted,1,rules,reversed).board.map(t=>reversed[t.k]));
 const marked=structuredClone(grown),at=marked.board.findIndex(t=>t.k!==0);marked.board[at]={k:4,v:4,isGold:true};marked.state.living.pinned.push(at);assert.deepEqual(advance(marked,20).board[at],marked.board[at]);
 for(const mutate of [s=>s.living.leaves[0].blades.pop(),s=>s.living.leaves[0].blades[0].age=Infinity,s=>s.living.leaves[0].blades[0].cycle=-1,s=>s.living.sheddingCursor=999999]){const bad=structuredClone(grown.state);mutate(bad);assert.throws(()=>restoreTreeState(bad));}
});
test('H backpressure keeps overdue leaves on the branch and resumes bounded shedding',()=>{
 const leaf={node:0,born:0,seed:456,blades:Array.from({length:7},()=>({age:0,cycle:0}))};for(let slot=0;slot<7;slot++)leaf.blades[slot].age=canopyBladeCycle(leaf,slot).shedAt-.5;
 const l={clock:100,sheddingCursor:0,canopyCursor:0,nodes:[{px:20,py:20,parent:-1,order:1,ink:1}],leaves:[leaf],fallingLeaves:Array.from({length:MAX_H_FALLING},(_,i)=>({x:60,y:40,born:100,angle:0,seed:i,shape:1,ink:2,scale:1})),groundLeaves:[]};
 updateStaggeredTreeCanopy(l,81,rules,palette,0,null);assert.equal(l.fallingLeaves.length,MAX_H_FALLING);assert(leaf.blades.every((_,slot)=>canopyBladeCycle(leaf,slot).phase==='aging'));const pixels=[];drawStaggeredTreeCanopy(l,81,rules,palette,0,(x,y)=>{if(x<40&&y<40)pixels.push([x,y]);});assert(pixels.length>0);
 l.fallingLeaves=[];l.clock++;updateStaggeredTreeCanopy(l,81,rules,palette,0,null);assert.equal(l.fallingLeaves.length,1);assert.equal(leaf.blades.filter((_,slot)=>canopyBladeCycle(leaf,slot).phase==='aging').length,6);
});
test('H excess ground litter fades over 180 generations instead of being truncated',()=>{
 const l={clock:1001,sheddingCursor:0,canopyCursor:0,nodes:[],leaves:[],fallingLeaves:[],groundLeaves:Array.from({length:700},(_,i)=>({x:i%81,y:79,angle:0,born:800,seed:i,shape:i,ink:2}))};updateStaggeredTreeCanopy(l,81,rules,palette,0,null);assert.equal(l.groundLeaves.length,700);assert.equal(l.groundLeaves.filter(v=>v.fadeStart!==undefined).length,538);
 l.clock+=179;updateStaggeredTreeCanopy(l,81,rules,palette,0,null);assert.equal(l.groundLeaves.length,700);l.clock++;updateStaggeredTreeCanopy(l,81,rules,palette,0,null);assert.equal(l.groundLeaves.length,162);
});
