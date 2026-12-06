import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DEFAULT_TREE_RULES,DEFAULT_TREE_LIVING_RULES,treeModeRules,updateTreePreferences,selectTreePreferencesMode,validateTreePreferences} from '../js/tree-settings.js';
import {createTreeState,runTreeGeneration,validateTreeSnapshot} from '../js/simulations/tree.js';
import {defaultWorkspaceSettings,serializeWorkspaceSettings,deserializeWorkspaceSettings} from '../js/workspace-settings.js';
const brush={color:'#ffffff',rainbow:false};
const context=(n=81)=>({n,currentPalette:['#000000','#888888','#ffffff'],currentBoardState:Array.from({length:n*n},()=>({k:0,v:0,isGold:false}))});
function advance(ctx,state,rules,count,selected=brush){for(let i=0;i<count;i++){const result=runTreeGeneration(ctx,state,rules,selected);ctx={...ctx,currentBoardState:result.nextBoardState};state=result.nextTreeState;}return {ctx,state};}
for(const rainbow of [false,true])test(`Living starts with exactly the Classic tree, then renews branches; rainbow=${rainbow}`,()=>{
 let ctx=context(),classic=context(),state=createTreeState(81,1234),old=createTreeState(81,1234),foundation=0;
 for(let i=0;i<400;i++){
  const living=runTreeGeneration(ctx,state,DEFAULT_TREE_LIVING_RULES,{...brush,rainbow}),original=runTreeGeneration(classic,old,DEFAULT_TREE_RULES,{...brush,rainbow});
  ctx={...ctx,currentBoardState:living.nextBoardState};state=living.nextTreeState;classic={...classic,currentBoardState:original.nextBoardState};old=original.nextTreeState;
  assert.deepEqual(ctx.currentBoardState,classic.currentBoardState);assert.equal(state.random,old.random);
  if(state.living.phase==='renewal'){foundation=i+1;break;}
 }
 assert(foundation>0);assert.equal(state.tips.length,0);
 const initial=structuredClone({ctx,state}),continued=advance(ctx,state,DEFAULT_TREE_LIVING_RULES,500,{...brush,rainbow});
 assert.notDeepEqual(continued.ctx.currentBoardState,initial.ctx.currentBoardState);
 assert(continued.state.living.nodes.length>initial.state.living.nodes.length,'new branches extend the retained structure');
 assert(continued.state.living.nodes.some(node=>node.width>node.base),'existing branches thicken');
 assert.deepEqual({ctx,state},initial,'continuation leaves old history immutable');
});
test('renewal and thickening can be controlled independently',()=>{
 const foundation=advance(context(),createTreeState(81,1234),{...DEFAULT_TREE_LIVING_RULES,bending:0},100);
 const off=advance(foundation.ctx,foundation.state,{...DEFAULT_TREE_LIVING_RULES,renewal:0,thickening:0,bending:0},400);
 assert.deepEqual(off.ctx.currentBoardState,foundation.ctx.currentBoardState);assert.equal(off.state.living.nodes.length,foundation.state.living.nodes.length);
 const buds=advance(foundation.ctx,foundation.state,{...DEFAULT_TREE_LIVING_RULES,renewal:100,thickening:0},400);
 assert(buds.state.living.nodes.length>foundation.state.living.nodes.length);
 const thick=advance(foundation.ctx,foundation.state,{...DEFAULT_TREE_LIVING_RULES,renewal:0,thickening:100},400);
 assert.equal(thick.state.living.nodes.length,foundation.state.living.nodes.length);assert(thick.state.living.nodes.some((node,i)=>node.width>foundation.state.living.nodes[i].width));
});
test('Classic and Living settings persist independently and old flat preferences retain Classic',()=>{
 let preferences=updateTreePreferences(DEFAULT_TREE_RULES,{...DEFAULT_TREE_LIVING_RULES,trunkWidth:8,renewal:75,bendingDelay:720});
 preferences=updateTreePreferences(preferences,{...DEFAULT_TREE_RULES,curvature:60});
 assert.deepEqual(treeModeRules(preferences),{...DEFAULT_TREE_RULES,curvature:60});
 assert.equal(treeModeRules(preferences,'living').trunkWidth,8);assert.equal(treeModeRules(preferences,'living').renewal,75);assert.equal(treeModeRules(preferences,'living').bendingDelay,720);
 preferences=selectTreePreferencesMode(preferences,'living');
 const settings=defaultWorkspaceSettings();settings.rules.tree=preferences;
 assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).rules.tree,preferences);
 assert.deepEqual(validateTreePreferences(DEFAULT_TREE_RULES),DEFAULT_TREE_RULES);
 for(const bad of [{mode:'bad'},{living:null},{living:[]},{living:{renewal:101}},{living:{thickening:-1}},{living:{mode:'bad'}}])assert.throws(()=>validateTreePreferences({...DEFAULT_TREE_RULES,...bad}));
});
test('late Living snapshots, gold protection and structure validation survive serialization',()=>{
 const ctx=context();ctx.currentBoardState[40*81+40]={k:1,v:1,isGold:true};
 const grown=advance(ctx,createTreeState(81,99),DEFAULT_TREE_LIVING_RULES,350);
 const checkpoint=validateTreeSnapshot(JSON.parse(JSON.stringify({treeVersion:1,rules:DEFAULT_TREE_LIVING_RULES,state:grown.state,brush})));
 assert.deepEqual(advance(grown.ctx,checkpoint.state,checkpoint.rules,100),advance(grown.ctx,grown.state,DEFAULT_TREE_LIVING_RULES,100));
 assert.deepEqual(grown.ctx.currentBoardState[40*81+40],ctx.currentBoardState[40*81+40]);
 const bad=structuredClone(checkpoint);bad.state.living.nodes[0].parent=0;assert.throws(()=>validateTreeSnapshot(bad));
});

test('thickening visibly widens a 249-cell trunk promptly and keeps developing',()=>{
 let grown={ctx:context(249),state:createTreeState(249,1234)};
 const rules={...DEFAULT_TREE_LIVING_RULES,renewal:0};
 while(grown.state.living?.phase!=='renewal')grown=advance(grown.ctx,grown.state,rules,1);
 const rowWidth=ctx=>ctx.currentBoardState.slice(244*249,245*249).filter(t=>t.k===2).length;
 const before=rowWidth(grown.ctx),early=advance(grown.ctx,grown.state,rules,100),later=advance(early.ctx,early.state,rules,400);
 assert(rowWidth(early.ctx)>=before+2,'actual trunk pixels widen within 100 renewal steps');
 assert(rowWidth(later.ctx)>rowWidth(early.ctx),'trunk continues to mature after the first widening');
 assert(later.state.living.nodes[0].width>later.state.living.nodes[0].base*1.315,'growth exceeds the old 31.5% ceiling');
});

test('automatic buds originate only on branches, never the trunk or its base',()=>{
 for(const seed of [1234,99,53]){
  let grown={ctx:context(),state:createTreeState(81,seed)};
  const rules={...DEFAULT_TREE_LIVING_RULES,renewal:100};
  while(grown.state.living?.phase!=='renewal')grown=advance(grown.ctx,grown.state,rules,1);
  const before=grown.state.living.nodes.length;
  grown=advance(grown.ctx,grown.state,rules,700);
  const added=grown.state.living.nodes.slice(before);assert(added.length>0);
  for(const node of added){assert(node.order>0);assert(grown.state.living.nodes[node.parent].order>0,'sprout parent belongs to the crown');}
  assert.equal(grown.state.roots,1,'renewal does not create a second trunk');
 }
});

test('version-1 Living recordings retain their original continuation',()=>{
 const initial={...createTreeState(81,1234),living:{version:1,phase:'foundation',clock:0,thickenCursor:0,nodes:[]}};
 const result=advance(context(),initial,DEFAULT_TREE_LIVING_RULES,380);
 // Captured from the d6c5a41 Living engine, before wood-priority growth.
 assert.equal(createHash('sha256').update(JSON.stringify({board:result.ctx.currentBoardState,state:result.state})).digest('hex'),'fc3b29cd6bd3785242acd85482b0afaa12d1e5c4da69254b6fc41c061d974a96');
});
