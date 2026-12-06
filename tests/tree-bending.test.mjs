import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DEFAULT_TREE_LIVING_RULES,validateTreeRules} from '../js/tree-settings.js';
import {createTreeState,runTreeGeneration,restoreTreeState,queueTreeGrowth} from '../js/simulations/tree.js';
import {bendTree,createTreeLayer,compactTree} from '../js/simulations/tree-bending.js';
const brush={color:'#ffffff',rainbow:false};
function setup(n=81){return {n,currentPalette:['#000000','#888888','#ffffff'],currentBoardState:Array.from({length:n*n},()=>({k:0,v:0,isGold:false}))};}
function advance(ctx,state,rules,count){for(let i=0;i<count;i++){const next=runTreeGeneration(ctx,state,rules,brush);ctx={...ctx,currentBoardState:next.nextBoardState};state=next.nextTreeState;}return {ctx,state};}
const rules={...DEFAULT_TREE_LIVING_RULES,renewal:0,thickening:35};

test('bending is on by default, moves the crown down, anchors the trunk and retains connected edge lengths',()=>{
 const grown=advance(setup(),createTreeState(81,1234),rules,800),nodes=grown.state.living.nodes;
 assert.equal(DEFAULT_TREE_LIVING_RULES.bending,45);
 assert(nodes.some(v=>v.order>0&&v.py>v.y+2),'actual downward displacement');
 for(const node of nodes){
  if(node.order===0){assert.equal(node.px,node.x);assert.equal(node.py,node.y);}
  const parent=nodes[node.parent];
  if(parent)assert(Math.abs(Math.hypot(node.px-parent.px,node.py-parent.py)-Math.hypot(node.x-parent.x,node.y-parent.y))<1e-8,'descendants stay attached');
 }
 const still=advance(setup(),createTreeState(81,1234),{...rules,bending:0},800);
 assert.notDeepEqual(grown.ctx.currentBoardState,still.ctx.currentBoardState,'bending moves visible pixels');
 assert(still.state.living.nodes.every(v=>v.px===v.x&&v.py===v.y));
 const restored=restoreTreeState(JSON.parse(JSON.stringify(grown.state)));
 assert.deepEqual(advance(grown.ctx,restored,rules,60),advance(grown.ctx,grown.state,rules,60),'mid-bend checkpoint resumes exactly');
});

test('thin limbs flex more than thick limbs and zero strength returns to the rest pose',()=>{
 const limb=width=>({clock:300,nodes:[{x:10,y:20,px:10,py:20,width:10,parent:-1,order:0,bend:0,born:0},
 {x:16,y:14,px:16,py:14,width,parent:0,order:1,bend:0,born:0}]});
 const thin=limb(1),thick=limb(8);
 for(let i=0;i<200;i++){bendTree(thin,81,80);bendTree(thick,81,80);}
 assert(thin.nodes[1].bend>thick.nodes[1].bend*2);
 for(let i=0;i<300;i++)bendTree(thin,81,0);
 assert(Math.abs(thin.nodes[1].py-14)<1e-8);
});

test('moving wood reveals its underlay, preserves manual strokes and gold, and follows palette sorting',()=>{
 const ctx=setup(20),living={nodes:[],owned:[],pinned:[],palette:[...setup().currentPalette]};
 const at=10*20+10;ctx.currentBoardState[at]={k:1,v:1,isGold:false};
 let layer=createTreeLayer(ctx,living);layer.capture(at,ctx.currentBoardState[at],2);layer.finish();ctx.currentBoardState[at]={k:2,v:2,isGold:false};
 living.nodes=[{x:10,y:10,px:13,py:10,parent:-1,width:1,ink:2}];
 layer=createTreeLayer(ctx,living);layer.erase();ctx.currentBoardState=layer.render();layer.finish();
 assert.equal(ctx.currentBoardState[at].k,1,'previous artwork revealed when branch moves');
 const painted=10*20+13;assert.equal(ctx.currentBoardState[painted].k,2);
 // A user recolors an owned pixel while the tree is paused.
 ctx.currentBoardState[painted]={k:1,v:1,isGold:false};
 const protectedAt=10*20+14;ctx.currentBoardState[protectedAt]={k:1,v:1,isGold:true};
 living.nodes[0].px=14;
 layer=createTreeLayer(ctx,living);layer.erase();ctx.currentBoardState=layer.render();layer.finish();
 assert.equal(ctx.currentBoardState[painted].k,1);assert.equal(ctx.currentBoardState[protectedAt].k,1);assert(ctx.currentBoardState[protectedAt].isGold);
 // Same-color user strokes are protected too, even when pixel comparison cannot distinguish them.
 const state={...createTreeState(20),living:{...living,version:3}};
 const pinned=queueTreeGrowth(ctx,state,[{i:painted}],rules,brush);
 assert.notEqual(pinned.living,state.living);assert(pinned.living.pinned.includes(painted));
 const sorted=setup(20);sorted.currentPalette.reverse();sorted.currentBoardState[at]={k:0,v:0,isGold:false};
 const sortLayer={nodes:[],owned:[[at,1,1,2,2]],pinned:[],palette:[...ctx.currentPalette]};
 const before=createTreeLayer(sorted,sortLayer).erase();assert.equal(before[at].k,1,'sort remaps ownership before restoring its background');
});

test('branch coarsening retains active tips, forks and valid snapshots at the structure limit',()=>{
 const n=81,living={version:3,phase:'renewal',clock:200,thickenCursor:0,woodCursor:0,hasBent:true,palette:setup().currentPalette,owned:[],pinned:[],nodes:[]};
 for(let i=0;i<8192;i++)living.nodes.push({x:20+i*.001,y:40,width:1,base:1,parent:i-1,order:i===0?0:1,root:0,born:0,bend:0,px:20+i*.001,py:40,ink:2});
 const state=createTreeState(n);state.living=living;state.tips=[{x:living.nodes.at(-1).x,y:40,angle:-1,width:1,budget:20,segment:5,remaining:5,node:8191,age:0,depth:1}];
 compactTree(living,state.tips);assert(living.nodes.length<5000);assert.equal(state.tips[0].node,living.nodes.length-1);restoreTreeState(state);
});

test('invalid poses and ownership are rejected before restoring artwork',()=>{
 const grown=advance(setup(),createTreeState(81,1234),rules,160);
 for(const mutate of [s=>s.living.nodes[1].bend=Infinity,s=>s.living.owned.push([-1,0,0,0,0]),s=>s.living.pinned.push(81*81),s=>s.living.nodes[1].ink=400]){
  const bad=structuredClone(grown.state);mutate(bad);assert.throws(()=>restoreTreeState(bad));
 }
});


test('version-2 recordings keep their original unbent renewal even with new defaults',()=>{
 const initial={...createTreeState(81,1234),living:{version:2,phase:'foundation',clock:0,thickenCursor:0,woodCursor:0,nodes:[]}};
 const grown=advance(setup(),initial,DEFAULT_TREE_LIVING_RULES,380);
 assert.equal(createHash('sha256').update(JSON.stringify({board:grown.ctx.currentBoardState,state:grown.state})).digest('hex'),'629e830bebc6c65cee05ebb1cbab8817e600e62a28d6f28c3446bde0756885f7');
});


test('maturation leaves the original crown upright before accumulated weight gradually bends it',()=>{
 let grown={ctx:setup(),state:createTreeState(81,1234)};
 while(grown.state.living?.phase!=='renewal')grown=advance(grown.ctx,grown.state,rules,1);
 const young=advance(grown.ctx,grown.state,rules,240);
 assert(young.state.living.nodes.some(node=>node.width>node.base),'wood thickens before bending');
 assert(young.state.living.nodes.every(node=>node.bend===0&&node.px===node.x&&node.py===node.y),'no bending during the 240-step maturation period');
 const onset=advance(young.ctx,young.state,rules,60),mature=advance(onset.ctx,onset.state,rules,500);
 const sag=s=>Math.max(...s.living.nodes.map(node=>node.py-node.y));
 assert(sag(onset.state)<1,'onset is gentle');assert(sag(mature.state)>sag(onset.state)+2,'weight bends the mature crown');
 const noGrowth=advance(grown.ctx,grown.state,{...rules,thickening:0,renewal:0},1000);
 assert(noGrowth.state.living.nodes.every(node=>node.bend===0),'waiting alone cannot bend a tree without added mass');
});

test('fresh thin limbs follow their parent but do not bend locally before maturing',()=>{
 const living={version:4,clock:600,nodes:[
 {x:10,y:20,px:10,py:20,width:10,base:5,parent:-1,order:0,bend:0,born:0},
 {x:16,y:14,px:16,py:14,width:2,base:1,parent:0,order:1,bend:0,born:500}]};
 for(let i=0;i<200;i++)bendTree(living,81,80);
 assert.equal(living.nodes[1].bend,0);
 living.clock=1100;for(let i=0;i<200;i++)bendTree(living,81,80);
 assert(living.nodes[1].py>14,'the same limb responds to its added mass after maturing');
});

test('version-3 recipes retain the original early bending trajectory',()=>{
 const initial={...createTreeState(81,1234),living:{version:3,phase:'foundation',clock:0,thickenCursor:0,woodCursor:0,nodes:[],hasBent:false,palette:setup().currentPalette,owned:[],pinned:[]}};
 const grown=advance(setup(),initial,DEFAULT_TREE_LIVING_RULES,600);
 assert.equal(createHash('sha256').update(JSON.stringify({board:grown.ctx.currentBoardState,state:grown.state})).digest('hex'),'79d78d977c6dc09811faf92be2c62482a3aa0c3f8814635b2c36cfc16d7f0d22');
});

test('extra descendant weight bends a supporting limb without requiring it to thicken',()=>{
 const tree=width=>({version:4,clock:800,nodes:[
  {x:10,y:20,px:10,py:20,width:10,base:10,parent:-1,order:0,bend:0,born:0},
  {x:16,y:14,px:16,py:14,width:2,base:2,parent:0,order:1,bend:0,born:0},
  {x:22,y:8,px:22,py:8,width,base:1,parent:1,order:2,bend:0,born:0}]});
 const original=tree(1),heavier=tree(3);
 for(let i=0;i<200;i++){bendTree(original,81,80);bendTree(heavier,81,80);}
 assert.equal(original.nodes[1].bend,0);assert(heavier.nodes[1].bend>0);
});


test('custom bending waits change onset in generations and survive a mid-run checkpoint',()=>{
 let foundation={ctx:setup(),state:createTreeState(81,1234)};
 while(foundation.state.living?.phase!=='renewal')foundation=advance(foundation.ctx,foundation.state,rules,1);
 const early=advance(foundation.ctx,foundation.state,{...rules,bendingDelay:0},180);
 assert(early.state.living.nodes.some(node=>node.bend!==0),'short wait permits early bending with added weight');
 const delayedRules={...rules,bendingDelay:600};
 const waiting=advance(foundation.ctx,foundation.state,delayedRules,600);
 assert(waiting.state.living.nodes.every(node=>node.bend===0),'600 generations retain the upright pose');
 const resumed=restoreTreeState(JSON.parse(JSON.stringify(waiting.state)));
 const mature=advance(waiting.ctx,resumed,delayedRules,300);
 assert(mature.state.living.nodes.some(node=>node.py>node.y+1));
 assert.deepEqual(mature,advance(waiting.ctx,waiting.state,delayedRules,300));
});

test('240 generations and 45% retain the exact previous default trajectory',()=>{
 const initial={...createTreeState(81,1234),living:{version:4,phase:'foundation',clock:0,thickenCursor:0,woodCursor:0,nodes:[],hasBent:false,palette:setup().currentPalette,owned:[],pinned:[]}};
 const grown=advance(setup(),initial,DEFAULT_TREE_LIVING_RULES,800);
 assert.equal(createHash('sha256').update(JSON.stringify({board:grown.ctx.currentBoardState,state:grown.state})).digest('hex'),'d633103c7ff4c4faba01b99db0bb784a036cdd670be696dd592ecf96935d5c56');
 const {bendingDelay,...legacyRules}=DEFAULT_TREE_LIVING_RULES;
 assert.equal(validateTreeRules(legacyRules).bendingDelay,240);
 assert.equal(DEFAULT_TREE_LIVING_RULES.bending,45);
 for(const invalid of [-1,2401,.5,NaN])assert.throws(()=>validateTreeRules({...DEFAULT_TREE_LIVING_RULES,bendingDelay:invalid}));
});
