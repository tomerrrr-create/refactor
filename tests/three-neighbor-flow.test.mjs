import test from 'node:test';
import assert from 'node:assert/strict';
import {runThreeNeighborFlowGeneration, threeNeighborTargets, THREE_NEIGHBOR_PERIOD} from '../js/simulations/three-neighbor-flow.js';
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

test('three fixed forward candidates fall back in order and never admit a fourth',()=>{
 const n=9, source=1, targets=threeNeighborTargets(n,source);
 assert.equal(targets.length,3);
 const paint={k:0,v:-1,isGold:false};
 function destination(blocked,phase,rankBlocked=false) {
  const board=Array.from({length:n*n},(_,v)=>({k:12,v,isGold:true}));
  board[source]=paint;
  targets.forEach((target,slot)=>{board[target]={k:slot<blocked&&rankBlocked?0:12,v:target,isGold:slot<blocked&&!rankBlocked};});
  // Leave a non-candidate available too: the engine must never use it as
  // fallback, even if every allowed candidate is blocked.
  const extra=[2,9,10,11].find(index=>!targets.includes(index));
  assert.notEqual(extra,undefined);
  board[extra]={k:23,v:extra,isGold:false};
  const writes=[];
  const watched=new Proxy(board,{set(array,key,value){if(value===paint&&Number(key)!==source)writes.push(Number(key));array[key]=value;return true;}});
  runThreeNeighborFlowGeneration(n,watched,phase);
  return writes[0];
 }
 for(const rankBlocked of [false,true]) {
  for(const blocked of [0,1,2,3]) {
   let moved=0;
   for(let phase=0;phase<100;phase++) {
    const to=destination(blocked,phase,rankBlocked);
    if(to!==undefined){moved++;assert.equal(to,targets[blocked]);}
   }
   if(blocked===3)assert.equal(moved,0);else assert(moved>35&&moved<80,'one 60% gate, independent of fallback depth');
  }
 }
});

test('only in-board forward neighbors are candidates, including tiny boards and edges',()=>{
 for(const n of [1,2,3,16,51])for(let i=0;i<n*n;i++) {
  const targets=threeNeighborTargets(n,i);
  assert(targets.length<=3);assert.equal(new Set(targets).size,targets.length);
  for(const target of targets){assert(target>=0&&target<n*n);assert(target!==i);assert(Math.abs(target%n-i%n)<=1);assert(Math.abs(Math.floor(target/n)-Math.floor(i/n))<=1);}
 }
});

test('Three-neighbor Flow conserves whole tiles and gold, and resumes exactly after phase wrap and live edits',()=>{
 for(const n of [1,2,16,51,100]) {
  const initial=makeBoard(n),board=initial.slice(),rules={method:'three_neighbor',polygonFlowPhase:THREE_NEIGHBOR_PERIOD-3};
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
 const board=makeBoard(n,colors.length);let previous=colors;const rules={method:'three_neighbor'};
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

test('Three-neighbor Flow and a personal cycle serialize through settings and profile snapshots',()=>{
 const settings=defaultWorkspaceSettings();settings.rules.spiral.method='three_neighbor';
 settings.simulationPreferences={...defaultSimulationPreferences(),geometricFlowCycle:['three_neighbor']};
 const restored=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings));
 assert.equal(restored.rules.spiral.method,'three_neighbor');
 assert.deepEqual(restored.simulationPreferences.geometricFlowCycle,['three_neighbor']);
 assert.equal(validateProfileSnapshot({settings}).settings.rules.spiral.method,'three_neighbor');
});

test('fresh paint joins the running flow without reinitializing the board or phase',()=>{
 const n=41,board=Array.from({length:n*n},(_,id)=>({k:12,v:id,isGold:false})),rules={method:'three_neighbor'};
 advance(n,board,rules,20);
 const paint={k:0,v:-1,isGold:false},start=n*n-2;board[start]=paint;
 advance(n,board,rules,120);
 const location=board.indexOf(paint),distance=index=>Math.hypot(index%n-20,Math.floor(index/n)-20);
 assert(distance(location)<distance(start));
 assert.equal(board.filter(tile=>tile===paint).length,1);
 assert.equal(rules.polygonFlowPhase,140);
});

