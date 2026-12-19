import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DEFAULT_TREE_RULES,treeModeRules,updateTreePreferences,validateTreeRules} from '../js/tree-settings.js';
import {createTreeState,restoreTreeState,runTreeGeneration,validateTreeSnapshot,queueTreeGrowth} from '../js/simulations/tree.js';
import {defaultWorkspaceSettings,serializeWorkspaceSettings,deserializeWorkspaceSettings} from '../js/workspace-settings.js';
const brush={color:'#ffffff',rainbow:false};
const context=()=>({n:121,currentPalette:['#000000','#777777','#ffffff'],currentBoardState:Array.from({length:121*121},()=>({k:0,v:0,isGold:false}))});
function advance(ctx,state,rules,count){for(let i=0;i<count;i++){const r=runTreeGeneration(ctx,state,rules,brush);ctx={...ctx,currentBoardState:r.nextBoardState};state=r.nextTreeState;}return {ctx,state};}
// Captured from the original Tree in 48e90d8: 121 cells, neutral material,
// 180 generations, default growth, normalized only to Tree's own runtime version.
const originalGrowth = [
 [false,1234,'46c7f9f066a971922bf1ba815530befdceed900717980c12d61981217f8c25c7'],
 [false,789,'94aea035f17cf7bead5db6159a958d7c386398705f208ccfbd2f5122fcd1b385'],
 [false,31415,'121cb546e79b53145ea49312e7a237ba0a0dbd7d042d75f649544c99d030ff4e'],
 [false,53,'7d3d13235c5e34d9d195f0812da6b7b4de5bdbbf63d74d659d984ddb25bf7423'],
 [true,1234,'0db888c662a840c9ad7da66336f5ed670824f0e2cd87129622eede2b6163bf0f'],
 [true,789,'d1456e62387c2cbff651f151e35da07e6e9e8abf7ba70e613747cc4dd0a242c7'],
 [true,31415,'c9a0ded6740af895bc927f4570cf1b7541c8dd2b54309a526c960f2bd9f3ccd1'],
 [true,53,'a997295e08b3e562c1fd1cab314b55ab99d00de73a01431a3d725cb41ca55d91']
];
test('human Living and Lush trees default to 4% and retain explicit saved or recorded widths',()=>{
 for (const mode of ['living-f','living-h']) {
  const current=treeModeRules(DEFAULT_TREE_RULES,mode);
  assert.equal(current.trunkWidth,4);
  const settings=defaultWorkspaceSettings();
  settings.rules.tree=updateTreePreferences(DEFAULT_TREE_RULES,{...current,trunkWidth:4.5});
  const restored=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings));
  assert.equal(treeModeRules(restored.rules.tree,mode).trunkWidth,4.5);
  const {trunkWidth,...withoutWidth}=current;
  const snapshot={treeVersion:1,rules:withoutWidth,state:createTreeState(121),brush};
  assert.equal(validateTreeSnapshot(snapshot).rules.trunkWidth,4.5);
  assert.equal(validateTreeSnapshot({...snapshot,rules:current}).rules.trunkWidth,4);
 }
});

test('default Tree reproduces the original solid and Rainbow trees',()=>{
 for(const [rainbow,seed,expected] of originalGrowth){
  let ctx=context(),state=createTreeState(ctx.n,seed);
  for(let i=0;i<180;i++){const r=runTreeGeneration(ctx,state,DEFAULT_TREE_RULES,{...brush,rainbow});ctx={...ctx,currentBoardState:r.nextBoardState};state=r.nextTreeState;}
  assert.equal(createHash('sha256').update(JSON.stringify({board:ctx.currentBoardState,state})).digest('hex'),expected,`rainbow=${rainbow}, seed=${seed}`);
 }
});
test('painting keeps the original nucleus eligibility without changing Tree preferences or live tips',()=>{
 const ctx=context(),state={...createTreeState(ctx.n,53),steps:20,roots:1};
 ctx.currentBoardState[30]={k:2,v:2,isGold:false};ctx.currentBoardState[31]={k:1,v:1,isGold:true};
 assert.equal(queueTreeGrowth(ctx,state,[{i:30},{i:31}],DEFAULT_TREE_RULES,brush).pendingSeed,null,'line-colored and gold cells do not seed new trunks');
 const queued=queueTreeGrowth(ctx,state,[{i:50},{i:40}],DEFAULT_TREE_RULES,brush);
 assert.equal(queued.pendingSeed,40);assert.equal(queued.roots,0);assert.equal(queued.random,state.random);assert.equal(state.pendingSeed,null);assert.equal(state.roots,1);
 assert.equal(queueTreeGrowth(ctx,state,[{i:30}],DEFAULT_TREE_RULES,{...brush,rainbow:true}).pendingSeed,30,'Rainbow accepts any unprotected painted color');
});
test('initial width and length change only the Tree run and longer budgets extend its growth',()=>{
 const ctx=context(),saved=structuredClone(ctx),seed=createTreeState(121,53),rules={...DEFAULT_TREE_RULES,trunkWidth:10,lengthBudget:300};
 const wide=advance(ctx,seed,rules,1),normal=advance(ctx,seed,DEFAULT_TREE_RULES,1);
 assert(wide.state.tips[0].width>normal.state.tips[0].width);assert(wide.state.tips[0].budget>normal.state.tips[0].budget);
 const short=advance(ctx,seed,{...DEFAULT_TREE_RULES,lengthBudget:30},150),long=advance(ctx,seed,rules,150);
 assert(long.ctx.currentBoardState.filter(t=>t.k===2).length>short.ctx.currentBoardState.filter(t=>t.k===2).length);
 assert.deepEqual(ctx,saved);assert.equal(seed.steps,0);
});
test('settings and active snapshots round-trip while defaults stay optional for old files',()=>{
 const settings=defaultWorkspaceSettings();settings.rules.tree={...DEFAULT_TREE_RULES,trunkWidth:8,lengthBudget:240};
 assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).rules.tree,settings.rules.tree);
 const result=advance(context(),createTreeState(121,97),settings.rules.tree,50);
 const snapshot=validateTreeSnapshot({treeVersion:1,rules:settings.rules.tree,state:result.state,brush});
 assert.deepEqual(advance(result.ctx,snapshot.state,snapshot.rules,40),advance(result.ctx,result.state,settings.rules.tree,40));
 assert(!Object.hasOwn(defaultWorkspaceSettings().rules,'tree'));
 for(const patch of [{trunkWidth:0},{trunkWidth:16},{lengthBudget:401},{lengthBudget:35},{branchChance:101},{branchInterval:0},{curvature:201},{extra:1}])assert.throws(()=>validateTreeRules({...DEFAULT_TREE_RULES,...patch}));
});

for(const rainbow of [false,true])test(`Tree protects gold and restores active branches exactly; rainbow=${rainbow}`,()=>{
 const ctx=context();ctx.currentBoardState[110*121+60]={k:1,v:1,isGold:true};const selected={...brush,rainbow};
 let board=ctx.currentBoardState,state=createTreeState(121,31);
 for(let i=0;i<55;i++){const r=runTreeGeneration({...ctx,currentBoardState:board},state,DEFAULT_TREE_RULES,selected);board=r.nextBoardState;state=r.nextTreeState;}
 const snapshot=JSON.parse(JSON.stringify({treeVersion:1,rules:DEFAULT_TREE_RULES,state,brush:selected})),restored=validateTreeSnapshot(snapshot);
 assert.deepEqual(runTreeGeneration({...ctx,currentBoardState:board},restored.state,restored.rules,restored.brush),runTreeGeneration({...ctx,currentBoardState:board},state,DEFAULT_TREE_RULES,selected));
 assert.deepEqual(board[110*121+60],ctx.currentBoardState[110*121+60]);
 const queued=queueTreeGrowth({...ctx,currentBoardState:board},state,[{i:80*121+10}],DEFAULT_TREE_RULES,selected);assert.equal(queued.pendingSeed,80*121+10);assert.equal(state.pendingSeed,null);
});
test('Tree validates tiny boards and malformed branch checkpoints',()=>{
 for(const n of [1,2,3]){let state=createTreeState(n,1),ctx={...context(),n,currentBoardState:Array.from({length:n*n},()=>({k:0,v:0,isGold:false}))};for(let i=0;i<15;i++){const r=runTreeGeneration(ctx,state,DEFAULT_TREE_RULES,brush);state=r.nextTreeState;ctx={...ctx,currentBoardState:r.nextBoardState};}restoreTreeState(state);}
 const valid=advance(context(),createTreeState(121,53),DEFAULT_TREE_RULES,1).state;
 for(const width of [NaN,-1,Infinity,100]){const bad=structuredClone(valid);bad.tips[0].width=width;assert.throws(()=>restoreTreeState(bad));}
});
