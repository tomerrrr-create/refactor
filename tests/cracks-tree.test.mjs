import test from 'node:test';
import assert from 'node:assert/strict';
import {createCracksState,restoreCracksState,runCracksGeneration,queueCracksGrowth} from '../js/simulations/cracks.js';
import {INITIAL_CRACKS_GROWTH,validateCracksGrowth} from '../js/cracks-settings.js';
import {defaultWorkspaceSettings,serializeWorkspaceSettings,deserializeWorkspaceSettings} from '../js/workspace-settings.js';
const fixture=(rainbow=false,n=121)=>({n,currentPalette:['#111111','#888888','#ffffff'],cracksBrush:{color:'#ffffff',rainbow},contourRules:{growth:{...INITIAL_CRACKS_GROWTH,area:'tree'}},currentBoardState:Array.from({length:n*n},()=>({k:0,v:0,isGold:false}))});
function advance(ctx,state,count){for(let i=0;i<count;i++){const r=runCracksGeneration(ctx,state);ctx={...ctx,currentBoardState:r.nextBoardState};state=r.nextCracksState;}return {ctx,state};}
test('tree has one bottom trunk, thick and thin branches, bounded tips and finite growth',()=>{
 const ctx=fixture(),saved=structuredClone(ctx),initial=createCracksState(ctx.n,1234);
 const first=advance(ctx,initial,1);assert.equal(first.state.roots,1);assert.equal(first.state.tips.length,1);assert(first.state.tips[0].y>ctx.n*.9);
 let run=first,maxTips=1,thin=false;
 for(let i=0;i<500;i++){
  run=advance(run.ctx,run.state,1);maxTips=Math.max(maxTips,run.state.tips.length);
  thin ||= run.state.tips.some(t=>t.depth>1 && t.width<1.5);
  assert(run.state.tips.length<=48);restoreCracksState(run.state);
 }
 assert(maxTips>=4);assert(thin);assert.equal(run.state.tips.length,0);
 const rowWidth=y=>run.ctx.currentBoardState.slice(y*ctx.n,(y+1)*ctx.n).filter(t=>t.k===2).length;
 assert(rowWidth(ctx.n-4)>=4,'base has a thick trunk');
 assert(run.ctx.currentBoardState.slice(0,Math.floor(ctx.n*.7)*ctx.n).some(t=>t.k===2),'branches grow upward');
 assert.deepEqual(advance(run.ctx,run.state,10).ctx.currentBoardState,run.ctx.currentBoardState,'finished tree does not paint endlessly');
 assert.deepEqual(ctx,saved);assert.equal(initial.steps,0);
});
for(const rainbow of [false,true])test(`tree snapshots resume exactly and protect gold; rainbow=${rainbow}`,()=>{
 const ctx=fixture(rainbow);ctx.currentBoardState[ctx.n*90+60]={k:1,v:1,isGold:true};
 const partial=advance(ctx,createCracksState(ctx.n,789),52),saved=JSON.parse(JSON.stringify(partial));
 const resumed=advance(saved.ctx,restoreCracksState(saved.state),100),continuous=advance(partial.ctx,partial.state,100);
 assert.deepEqual(resumed,continuous);assert.deepEqual(continuous.ctx.currentBoardState[ctx.n*90+60],ctx.currentBoardState[ctx.n*90+60]);
 assert(continuous.ctx.currentBoardState.every(t=>t.k>=0&&t.k<3&&t.k===t.v));
});
test('tree settings round-trip; painted nuclei grow another tree without advancing a paused board',()=>{
 const growth=validateCracksGrowth({...INITIAL_CRACKS_GROWTH,area:'tree'}),settings=defaultWorkspaceSettings();settings.rules.contour.growth=growth;
 assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).rules.contour.growth,growth);
 const ctx=fixture(),complete=advance(ctx,createCracksState(ctx.n,4),500),before=structuredClone(complete);
 const index=100*ctx.n+15,queued=queueCracksGrowth(complete.ctx,complete.state,[{i:index}]);
 assert.equal(queued.pendingSeed,index);assert.deepEqual(complete,before);
 const next=advance(complete.ctx,queued,10);assert.equal(next.state.roots,1);assert(next.state.tips.some(t=>t.x<30));
});
test('tiny boards and invalid tree checkpoints stay bounded',()=>{
 for(const n of [1,2,3]){const result=advance(fixture(false,n),createCracksState(n,1),20);restoreCracksState(result.state);}
 const result=advance(fixture(),createCracksState(121,1),1);
 for(const value of [NaN,-1,Infinity,100]){
  const bad=structuredClone(result.state);bad.tips[0].width=value;assert.throws(()=>restoreCracksState(bad));
 }
});
