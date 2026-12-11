import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runRankFlowGeneration, rankSwapChance, RANK_FLOW_PERIOD} from '../js/simulations/rank-flow.js';
import {runSpiralGeneration} from '../js/simulations/spiral.js';
import {sortColorsArray, SORT_MODES} from '../js/colors.js';
import {defaultWorkspaceSettings,defaultSimulationPreferences,serializeWorkspaceSettings,deserializeWorkspaceSettings} from '../js/workspace-settings.js';
import {validateProfileSnapshot} from '../js/profile-state.js';
const palette=Array.from({length:24},(_,i)=>i);
function makeBoard(n,size=24) {
 let seed=391;
 return Array.from({length:n*n},(_,id)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return{k:Math.floor(seed/2**32*size),v:id,prevK:null,isGold:id%523===0};});
}
function advance(n,board,rules,count,colors=palette) {
 for(let i=0;i<count;i++)runSpiralGeneration({n,currentBoardState:board,currentPalette:colors,spiralRules:rules});
}
const average=tiles=>tiles.reduce((sum,tile)=>sum+tile.k,0)/tiles.length;

test('rank-gap probability grows linearly from zero to Octagon’s 60% maximum',()=>{
 assert.equal(rankSwapChance(5,5,24),0);
 assert.equal(rankSwapChance(0,23,24),.6);
 assert.equal(rankSwapChance(0,6,13),.3);
 assert(rankSwapChance(0,2,24)<rankSwapChance(0,8,24));
 assert.equal(rankSwapChance(0,0,1),0);
 assert.equal(rankSwapChance(0,100,2),.6);
});

test('Rank Flow retains exactly Octagon targeting when the acceptance gates are equalized',async()=>{
 // Disable only the new acceptance law in an in-memory copy. The unmodified
 // Octagon branch is the reference for neighbor ties, arithmetic and scan order.
 let source=await readFile(new URL('../js/simulations/rank-flow.js',import.meta.url),'utf8');
 source=source.replace('if (bestScore > 0.15)', 'if (bestScore > 0.15 && Math.random() < .6)').replace(' &&\n                    rankFlowSample(i, phase) < rankSwapChance(board[i].k, board[target_i].k, paletteLength)', '');
 const {runRankFlowGeneration:equalized}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 const native=Math.random, random=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 try {
  for(const n of [1,2,7,32,61]) {
   const board=makeBoard(n),reference=structuredClone(board),a=random(47),b=random(47);
   for(let frame=0;frame<16;frame++) {
    // Octagon samples before checking gold/rank eligibility. Both copies use
    // a gate per candidate, including candidates that will later be rejected.
    Math.random=a;equalized(n,board,24,frame);
    Math.random=b;runSpiralGeneration({n,currentBoardState:reference,currentPalette:palette,spiralRules:{method:'down'}});
    assert.deepEqual(board,reference,'same Octagon geometry and swaps');
   }
  }
 }finally{Math.random=native;}
});

test('Rank Flow conserves whole tiles and gold, and resumes exactly after phase wrap and live edits',()=>{
 for(const n of [1,2,16,51,100]) {
  const initial=makeBoard(n),board=initial.slice(),rules={method:'rank_flow',polygonFlowPhase:RANK_FLOW_PERIOD-3};
  advance(n,board,rules,9);assert.equal(rules.polygonFlowPhase,6);
  assert.equal(new Set(board).size,initial.length);
  assert.deepEqual(board.map(t=>t.v).sort((a,b)=>a-b),initial.map(t=>t.v));
  initial.forEach((tile,i)=>{if(tile.isGold)assert.strictEqual(board[i],tile);});
  if(n>2)board[1]={k:0,v:-1,isGold:false};
  const restored=structuredClone(board),recorded=structuredClone(rules);
  advance(n,board,rules,31);advance(n,restored,recorded,31);
  assert.deepEqual(restored,board);assert.deepEqual(recorded,rules);
 }
});

test('one central core follows all ten palette sort methods, including live rank remapping',()=>{
 const n=41,colors=['#000000','#ffffff','#e31324','#238e35','#1832c8','#f7dd29','#a81fc1','#13bccb','#5b2931','#80d25b','#ed9253','#7e7e7e'];
 const board=makeBoard(n,colors.length);let previous=colors;const rules={method:'rank_flow'};
 for(const {method} of SORT_MODES) {
  const sorted=sortColorsArray(colors,method);
  for(const tile of board)tile.k=sorted.indexOf(previous[tile.k]);
  previous=sorted;advance(n,board,rules,800,sorted);
  const near=board.filter((_,i)=>Math.hypot(i%n-20,Math.floor(i/n)-20)<3);
  const far=board.filter((_,i)=>Math.hypot(i%n-20,Math.floor(i/n)-20)>22);
  assert(average(near)<1.5,method+' starts with early colors at the single center');
  assert(average(far)-average(near)>4,method+' ordered outward');
 }
});

test('Rank Flow and a personal cycle serialize through settings and profile snapshots',()=>{
 const settings=defaultWorkspaceSettings();settings.rules.spiral.method='rank_flow';
 settings.simulationPreferences={...defaultSimulationPreferences(),geometricFlowCycle:['rank_flow']};
 const restored=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings));
 assert.equal(restored.rules.spiral.method,'rank_flow');
 assert.deepEqual(restored.simulationPreferences.geometricFlowCycle,['rank_flow']);
 assert.equal(validateProfileSnapshot({settings}).settings.rules.spiral.method,'rank_flow');
});

test('fresh paint joins the running flow without reinitializing the board or phase',()=>{
 const n=41,board=Array.from({length:n*n},(_,id)=>({k:12,v:id,isGold:false})),rules={method:'rank_flow'};
 advance(n,board,rules,20);
 const paint={k:0,v:-1,isGold:false},start=n*n-2;board[start]=paint;
 advance(n,board,rules,120);
 const location=board.indexOf(paint),distance=index=>Math.hypot(index%n-20,Math.floor(index/n)-20);
 assert(distance(location)<distance(start));
 assert.equal(board.filter(tile=>tile===paint).length,1);
 assert.equal(rules.polygonFlowPhase,140);
});

test('actual swap frequency favors distant ranks over adjacent ranks',()=>{
 const trials=4000,n=7,start=10;
 function moved(gap) {
  let swaps=0;
  for(let phase=0;phase<trials;phase++) {
   const board=Array.from({length:n*n},()=>({k:gap,isGold:false}));
   const paint={k:0,isGold:false};board[start]=paint;
   runRankFlowGeneration(n,board,24,phase);
   if(board[start]!==paint)swaps++;
  }
  return swaps/trials;
 }
 const close=moved(1),distant=moved(23);
 assert(Math.abs(close-.6/23)<.015,'adjacent ranks exchange infrequently');
 assert(Math.abs(distant-.6)<.03,'maximal rank gap retains Octagon’s 60% chance');
 assert(distant>close*10);
});
