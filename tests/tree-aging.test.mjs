import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createTreeState,runTreeGeneration,restoreTreeState} from '../js/simulations/tree.js';
import {DEFAULT_TREE_RULES,defaultTreeRulesForMode,treeModeRules,validateTreeRules,updateTreePreferences,treeControlsForMode} from '../js/tree-settings.js';
import {defaultWorkspaceSettings,serializeWorkspaceSettings,deserializeWorkspaceSettings} from '../js/workspace-settings.js';
import {observeTreeAging,treeAgingTorque,TREE_AGING_RAMP,treeRetirementOpacity} from '../js/simulations/tree-aging.js';
import {compactTree,bendTree} from '../js/simulations/tree-bending.js';
const palette=['#101815','#9b6a45','#426b35','#86d669','#ce3b55','#edce64','#aa69ca','#e5d9b8'],brush={color:palette[1],rainbow:false};
const original={...treeModeRules(DEFAULT_TREE_RULES,'living-h'),seasonLength:300};delete original.agingEnabled;
const enabled={...original,agingEnabled:true};
const fresh=(seed=1234,n=61)=>({n,state:createTreeState(n,seed),board:Array.from({length:n*n},()=>({k:0,v:0,isGold:false}))});
function advance(scene,count,rules=enabled){let {n,state,board}=scene;for(let i=0;i<count;i++){const r=runTreeGeneration({n,currentBoardState:board,currentPalette:palette},state,rules,brush);state=r.nextTreeState;board=r.nextBoardState;}return {n,state,board};}
const digest=scene=>createHash('sha256').update(JSON.stringify({state:scene.state,board:scene.board})).digest('hex');

test('disabled opt-in is pixel/runtime exact against the pre-feature engine',()=>{
 const legacy={...original,trunkWidth:4.5};
 const absent=advance(fresh(),900,legacy),off=advance(fresh(),900,{...legacy,agingEnabled:false});
 assert.equal(digest(absent),'329fdebd4eb9c901614c4b488fe14d0a41ad4d352d3f994320ab6191bff0a1d2');assert.deepEqual(off,absent);assert.equal(absent.state.living.aging,undefined);
});
test('only H defaults aging on; saved Off and legacy recorded rules remain independent',()=>{
 assert(!treeControlsForMode('living-f').some(c=>c.key==='agingEnabled'));assert(!treeControlsForMode('living-g').some(c=>c.key==='agingEnabled'));assert.equal(treeModeRules(DEFAULT_TREE_RULES,'living-h').agingEnabled,true);
 assert.equal(defaultTreeRulesForMode('living-h').agingEnabled,true);
 assert.equal(validateTreeRules(original).agingEnabled,undefined);
 const offPrefs=updateTreePreferences(DEFAULT_TREE_RULES,{...enabled,agingEnabled:false});
 const offSettings=defaultWorkspaceSettings();offSettings.rules.tree=offPrefs;
 assert.equal(treeModeRules(deserializeWorkspaceSettings(serializeWorkspaceSettings(offSettings)).rules.tree,'living-h').agingEnabled,false);
 assert.throws(()=>validateTreeRules({...enabled,mode:'living-f'}));assert.throws(()=>validateTreeRules({...enabled,agingEnabled:1}));
 const prefs=updateTreePreferences(DEFAULT_TREE_RULES,enabled),settings=defaultWorkspaceSettings();settings.rules.tree=prefs;
 assert.equal(treeModeRules(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).rules.tree,'living-h').agingEnabled,true);assert(!treeModeRules(prefs,'living-f').agingEnabled);
});
test('quiet detection ignores foliage/tiny drift, counts 200 actual enabled generations, and resets on meaningful movement',()=>{
 const l={version:15,clock:0,nodes:[{px:20,py:20,width:2}]};
 for(let i=0;i<199;i++){l.clock++;l.nodes[0].px+=.0001;l.leaves=[{born:l.clock}];observeTreeAging(l,enabled);}assert.equal(l.aging.started,false);
 observeTreeAging(l,{...enabled,agingEnabled:false});assert.equal(l.aging.probeTicks,199);
 l.clock++;observeTreeAging(l,enabled);assert.equal(l.aging.started,true);
 const moving={version:15,clock:0,nodes:[{px:20,py:20,width:2}]};for(let i=0;i<400;i++){moving.clock++;moving.nodes[0].px+=.04;observeTreeAging(moving,enabled);}assert.equal(moving.aging.started,false);
 const parent={order:0},node={order:1,senescenceAge:TREE_AGING_RAMP};assert.equal(treeAgingTorque(node,parent,0),Math.PI/18);assert.equal(treeAgingTorque(node,{order:1},0),0);assert.equal(treeAgingTorque({...node,order:0},parent,0),0);
 assert.equal(treeRetirementOpacity({retirement:300}),.5);
});

test('real seeded long runs start aging, retire small wood, and actually grow replacement shoots',()=>{
 for(const seed of [1234,42]){
  let scene=fresh(seed),startedAt=null,checkpoint=null,sawFade=false,sawReplacementGrowth=false,protectedWood=null;
  for(let i=0;i<7200;i++){
   scene=advance(scene,1);const l=scene.state.living;
   sawReplacementGrowth ||= scene.state.tips.some(tip=>tip.rejuvenated&&tip.age>=5);
   if(l.aging?.started&&startedAt===null){startedAt=scene.state.steps;protectedWood=l.nodes.filter(v=>v.order<=1&&v.born===0).map(v=>[v.x,v.y,v.base]);}
   if(l.nodes.some(v=>v.retirement>0&&v.retirement<600)){sawFade=true;if(!checkpoint)checkpoint=structuredClone(scene);}
  }
  const l=scene.state.living;
  assert(startedAt>200&&startedAt<4000,'quiet detector must actually trigger in a normal run');assert(sawFade);assert(l.aging.retired>=2);assert(sawReplacementGrowth,'replacement must extend for several generations');assert(l.aging.renewed>=1,'at least one replacement must advance, not merely queue');assert(l.nodes.some(v=>v.born>startedAt+1800));assert(l.nodes.some(v=>v.senescenceAge===1200));
  assert.deepEqual(l.nodes.filter(v=>v.order<=1&&v.born===0).map(v=>[v.x,v.y,v.base]),protectedWood);
  const restored=restoreTreeState(JSON.parse(JSON.stringify(checkpoint.state)));assert.notEqual(restored.living.aging.baseline,checkpoint.state.living.aging.baseline);
  assert.deepEqual(advance({...structuredClone(checkpoint),state:restored},700),advance(checkpoint,700));
  const noSag=structuredClone(scene);for(const node of noSag.state.living.nodes)delete node.senescenceAge;
  const sag=advance(scene,30,{...enabled,agingEnabled:false}),straight=advance(noSag,30,{...enabled,agingEnabled:false});
  assert(sag.state.living.nodes.reduce((sum,node,i)=>sum+Math.hypot(node.px-straight.state.living.nodes[i].px,node.py-straight.state.living.nodes[i].py),0)>1,'aging must visibly change the wood pose');
  if(seed===1234){const dense=structuredClone(scene.state),l=dense.living;while(l.nodes.length<8145){const i=l.nodes.length;l.nodes.push({...l.nodes.at(-1),parent:i-1,root:0,order:7});}compactTree(l,dense.tips);assert(l.nodes.length<8145);restoreTreeState(dense);}
  const painted=structuredClone(scene);painted.board[scene.n*20+20]={k:4,v:4,isGold:true};assert.deepEqual(advance(painted,30).board[scene.n*20+20],painted.board[scene.n*20+20]);
  const off=advance(scene,100,{...enabled,agingEnabled:false});assert.equal(off.state.living.aging.elapsed,l.aging.elapsed);assert.equal(off.state.living.aging.retired,l.aging.retired);assert.deepEqual(off.state.living.nodes.slice(0,l.nodes.length).map(v=>v.senescenceAge),l.nodes.map(v=>v.senescenceAge));
  for(const mutate of [s=>s.living.aging.elapsed=Infinity,s=>s.living.aging.baseline=[[NaN,0,1]],s=>s.living.nodes[0].retirement=600,s=>s.living.nodes[0].senescenceAge=-1]){const bad=structuredClone(scene.state);mutate(bad);assert.throws(()=>restoreTreeState(bad));}
  console.log(JSON.stringify({seed,startedAt,retired:l.aging.retired,replacementShoots:l.aging.renewed,nodes:l.nodes.length}));
 }
});

test('subtree boundary limits added aging before a distant tip leaves the board',()=>{
 const points=[[20,30,0,-1],[40,40,1,0],[58,58,1,1]],living={version:15,clock:3000,aging:{started:true},nodes:points.map(([x,y,order,parent])=>({x,y,px:x,py:y,order,parent,width:1,base:1,born:0,bend:0,senescenceAge:1200}))};
 for(let i=0;i<500;i++)bendTree(living,61,35,360);
 assert(living.nodes[2].py>58);assert(living.nodes.every(node=>node.px>=0&&node.py>=0&&node.px<60&&node.py<60));
});
