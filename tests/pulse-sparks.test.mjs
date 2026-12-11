import test from 'node:test';
import assert from 'node:assert/strict';
import {createPulseState,restorePulseState,pulseOrdinals,runPulseSparksGeneration,PULSE_INTERVAL} from '../js/simulations/pulse-sparks.js';
import {runSpiralGeneration} from '../js/simulations/spiral.js';
import {sortColorsArray,SORT_MODES} from '../js/colors.js';
import {defaultWorkspaceSettings,defaultSimulationPreferences,serializeWorkspaceSettings,deserializeWorkspaceSettings} from '../js/workspace-settings.js';
import {validateProfileSnapshot} from '../js/profile-state.js';
const palette=['#000000','#ffffff','#e31324','#238e35','#1832c8','#f7dd29','#a81fc1','#13bccb','#5b2931','#80d25b','#ed9253','#7e7e7e'];
const tile=(k=3,isGold=false)=>({k,v:k,isGold,prevK:null});
function collisionFixture(same=false,rank=3) {
 const n=5,board=Array.from({length:25},()=>tile(0,true)),state=createPulseState(n);
 for(const index of [11,12,13])board[index]=tile(rank);
 state.frame=1;state.front=[[11,51,5],[13,same?51:72,5]];state.cooldown[11]=state.cooldown[13]=4;
 return {n,board,state};
}

test('sources are one-based Fibonacci or prime palette ordinals',()=>{
 const mask=pulseOrdinals(24);
 assert.deepEqual([...mask.keys()].filter(i=>mask[i]),[1,2,3,5,7,8,11,13,17,19,21,23]);
 const board=Array.from({length:16},(_,i)=>tile(i%12)),state=runPulseSparksGeneration(4,board,palette).state;
 assert(state.front.length>0);
 assert(state.front.every(([i])=>mask[board[i].k+1]));
 assert.equal(state.frame,1);
});

test('distinct waves immediately advance the collision rank once, without a flash or pending transition',()=>{
 for(const rank of [3,11]) {
  const {n,board,state}=collisionFixture(false,rank);
  let result=runPulseSparksGeneration(n,board,palette,state);
  assert.equal(board[12].k,(rank+1)%12);assert.deepEqual(result.state.sparks,[]);
  result=runPulseSparksGeneration(n,board,palette,result.state);
  assert.equal(board[12].k,(rank+1)%12);
  assert(!result.state.sparks.some(s=>s.index===12));
 }
});

test('branches of the same emission merge without a false spark and a lone front reaches eight neighbors',()=>{
 const {n,board,state}=collisionFixture(true);
 const result=runPulseSparksGeneration(n,board,palette,state);
 assert.equal(board[12].k,3);assert.equal(result.state.sparks.length,0);
 const open=Array.from({length:25},()=>tile(3,true)),wave=createPulseState(5);
 for(const index of [6,7,8,11,12,13,16,17,18])open[index].isGold=false;
 wave.frame=1;wave.front=[[12,4,5]];wave.cooldown[12]=4;
 const next=runPulseSparksGeneration(5,open,palette,wave).state;
 assert.deepEqual(next.front.map(w=>w[0]),[6,7,8,11,13,16,17,18]);
 assert(next.front.every(w=>w[1]===4));
});

test('source offset shifts only when absent, persists and wraps cyclically',()=>{
 const board=Array.from({length:9},()=>tile(3));let state=createPulseState(3);state.frame=1;
 state=runPulseSparksGeneration(3,board,palette,state).state;assert.equal(state.offset,1);
 board.forEach(t=>t.k=2);state=runPulseSparksGeneration(3,board,palette,state).state;assert.equal(state.offset,1);
 state.offset=11;state=runPulseSparksGeneration(3,board,palette,state).state;assert.equal(state.offset,0);
 const gold=Array.from({length:9},()=>tile(3,true));state.offset=7;
 state=runPulseSparksGeneration(3,gold,palette,state).state;assert.equal(state.offset,7);
});

test('collision advancement follows all ten live sorts and does not overwrite later brush/gold edits',()=>{
 for(const {method} of SORT_MODES) {
  const {n,board,state}=collisionFixture();
  const sorted=sortColorsArray(palette,method);
  for(const t of board)t.k=sorted.indexOf(palette[t.k]);
  const rank=sorted.indexOf(palette[3]);
  const next=runPulseSparksGeneration(n,board,sorted,state).state;
  assert.equal(board[12].k,(rank+1)%12,method);
  assert.deepEqual(next.sparks,[]);
 }
 for(const gold of [false,true]) {
  const {n,board,state}=collisionFixture();const next=runPulseSparksGeneration(n,board,palette,state).state;
  board[12].k=6;board[12].isGold=gold;
  runPulseSparksGeneration(n,board,palette,next);assert.equal(board[12].k,6);
 }
});

test('signals, collision results, offset and cadence resume exactly through JSON and size changes',()=>{
 for(const n of [1,2,16,51,100]) {
  const board=Array.from({length:n*n},(_,i)=>tile((i*7+3)%12,i%523===0)),rules={method:'pulse_sparks'};
  const gold=board.map((t,i)=>t.isGold?i:-1).filter(i=>i>=0);
  for(let frame=0;frame<19;frame++)runSpiralGeneration({n,currentBoardState:board,currentPalette:palette,spiralRules:rules});
  const copy=structuredClone(board),recorded={method:'pulse_sparks',pulseState:restorePulseState(JSON.parse(JSON.stringify(rules.pulseState)))};
  for(let frame=0;frame<31;frame++) {
   runSpiralGeneration({n,currentBoardState:board,currentPalette:palette,spiralRules:rules});
   runSpiralGeneration({n,currentBoardState:copy,currentPalette:palette,spiralRules:recorded});
  }
  assert.deepEqual(board,copy);assert.deepEqual(rules,recorded);
  gold.forEach(i=>assert.equal(board[i].k,(i*7+3)%12));
  assert.equal(rules.pulseState.frame,50);
  const resized=runPulseSparksGeneration(3,Array.from({length:9},()=>tile()),palette,rules.pulseState);
  assert.equal(resized.state.n,3);assert.equal(resized.state.frame,1);
 }
});

test('bounded runtime validation rejects malformed arrays, duplicate fronts and invalid pending sparks',()=>{
 const state=createPulseState(3);assert.deepEqual(restorePulseState(state),state);
 for(const change of [{cooldown:[]},{offset:-1},{frame:-1},{front:[[0,1,3],[0,2,3]]},{sparks:[{index:10,rank:0,base:'#000',flash:'#fff'}]}])assert.throws(()=>restorePulseState({...state,...change}));
 const uniform=Array.from({length:81},()=>tile(0));let runtime,changes=0,emissions=0;
 for(let frame=0;frame<64;frame++) {
  const before=uniform.map(tile=>tile.k);
  const result=runPulseSparksGeneration(9,uniform,palette,runtime);runtime=result.state;
  restorePulseState(runtime);changes+=uniform.filter((tile,index)=>tile.k!==before[index]).length;emissions+=runtime.front.length;
  assert.deepEqual(runtime.sparks,[]);
  if(frame===0)assert(runtime.front.length>0&&runtime.front.length<81,'distributed startup');
 }
 assert(changes>0&&emissions>0,'uniform input still evolves without flashes');
 assert.equal(PULSE_INTERVAL,8);
});

test('new mode and custom cycle persist in settings and profiles',()=>{
 const settings=defaultWorkspaceSettings();settings.rules.spiral.method='pulse_sparks';
 settings.simulationPreferences={...defaultSimulationPreferences(),geometricFlowCycle:['pulse_sparks']};
 const decoded=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings));
 assert.equal(decoded.rules.spiral.method,'pulse_sparks');
 assert.deepEqual(decoded.simulationPreferences.geometricFlowCycle,['pulse_sparks']);
 assert.equal(validateProfileSnapshot({settings}).settings.rules.spiral.method,'pulse_sparks');
});
