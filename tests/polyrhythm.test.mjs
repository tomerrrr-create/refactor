import test from 'node:test';
import assert from 'node:assert/strict';
import {createPolyrhythmState,restorePolyrhythmState,runPolyrhythmGeneration,validatePolyrhythmRatio,
 DEFAULT_POLYRHYTHM_ROTATION,POLYRHYTHM_PRESETS,validatePolyrhythmCycle,validatePolyrhythmRotation} from '../js/simulations/polyrhythm.js';
import {defaultWorkspaceSettings,deserializeWorkspaceSettings,serializeWorkspaceSettings} from '../js/workspace-settings.js';

const makeBoard = n => Array.from({length:n*n}, (_,k)=>({k,v:k+.25,isGold:false,prevK:null}));
const colors = board => board.map(tile=>tile.k);

test('three horizontal beats and four vertical beats share one clockwise turn',()=>{
 const initial=[0,1,2,3];
 for(const [phase,expected] of [[0,initial],[2,[2,3,0,1]],[3,[1,0,3,2]],[11,[2,0,3,1]],[23,initial]]){
  const board=makeBoard(2);
  const state=restorePolyrhythmState({version:1,n:2,phase});
  runPolyrhythmGeneration(2,board,state);
  assert.deepEqual(colors(board),expected);
  assert.deepEqual(board.map(tile=>tile.v),expected.map(k=>k+.25));
  assert.equal(state.phase,(phase+1)%24);
 }
});

test('painted colors enter the rhythm, gold stays fixed and a saved phase continues exactly',()=>{
 const n=249, board=makeBoard(n), state=createPolyrhythmState(n);
 board[0].isGold=true;
 board[1].k=3;
 board[1].v=3;
 const histogram=colors(board).sort((a,b)=>a-b);
 for(let i=0;i<11;i++) runPolyrhythmGeneration(n,board,state);
 const checkpoint=JSON.parse(JSON.stringify(state)), copy=structuredClone(board);
 const resumed=restorePolyrhythmState(checkpoint);
 for(let i=0;i<37;i++){
  runPolyrhythmGeneration(n,board,state);
  runPolyrhythmGeneration(n,copy,resumed);
 }
 assert.deepEqual(board,copy);
 assert.deepEqual(state,resumed);
 assert.equal(board[0].k,0);
 assert.deepEqual(colors(board).sort((a,b)=>a-b),histogram);
 assert.throws(()=>restorePolyrhythmState({...checkpoint,phase:24}),/Invalid Polyrhythm state/);
});

test('custom ratios control the spacing of beats and round-trip in snapshots and profiles',()=>{
 const ratio=validatePolyrhythmRatio({horizontal:2,vertical:5});
 const original=createPolyrhythmState(2,ratio,false);
 for(const [phase,expected] of [[0,[0,1,2,3]],[1,[2,3,0,1]],[4,[1,0,3,2]],[9,[2,0,3,1]]]){
  const board=makeBoard(2), state=restorePolyrhythmState(JSON.parse(JSON.stringify({...original,phase})));
  runPolyrhythmGeneration(2,board,state);
  assert.deepEqual(colors(board),expected);
  assert.deepEqual(state.ratio,ratio);
 }
 assert.throws(()=>restorePolyrhythmState({...original,phase:20}),/Invalid Polyrhythm state/);
 for (const horizontal of [0,13,2.5,'2']) assert.throws(()=>validatePolyrhythmRatio({horizontal,vertical:5}),/Invalid Polyrhythm ratio/);
 const settings=defaultWorkspaceSettings();
 const rotation={size:5,skipPercent:30,steps:2,direction:'counterclockwise'};
 settings.simulationPreferences={polyrhythmRatio:ratio,polyrhythmCoordinated:true,polyrhythmBlendSharedBeat:false,polyrhythmRotation:rotation,polyrhythmAnimateTiles:true};
 const restored=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings));
 assert.deepEqual(restored.cycles.polyrhythm[0],{ratio,rotation:{size:5,skipPercent:30,steps:2},blendSharedBeat:true,sortAware:false,sortAllowance:25,enabled:true});
 assert.equal(restored.simulationPreferences?.polyrhythmCoordinated,undefined);
 assert.equal(restored.simulationPreferences?.polyrhythmAnimateTiles,undefined);
 assert.equal(restored.simulationPreferences?.polyrhythmRatio,undefined);
 assert.deepEqual(restored.cycles.polyrhythm.slice(1),validatePolyrhythmCycle(POLYRHYTHM_PRESETS).slice(1));
});

test('2:4 and 4:8 produce the same steps with the same seeded block rotation',()=>{
 const n=9, rotation={...DEFAULT_POLYRHYTHM_ROTATION,size:4,skipPercent:25};
 const first=makeBoard(n), second=structuredClone(first);
 const firstState=createPolyrhythmState(n,{horizontal:2,vertical:4},false,rotation,817);
 const secondState=createPolyrhythmState(n,{horizontal:4,vertical:8},false,rotation,817);
 for(let generation=0;generation<16;generation++){
  runPolyrhythmGeneration(n,first,firstState);
  runPolyrhythmGeneration(n,second,secondState);
  assert.deepEqual(first,second);
  assert.equal(firstState.phase,secondState.phase);
  assert.equal(firstState.rotationRandom,secondState.rotationRandom);
 }
});

test('each Polyrhythm slot round-trips its own controls and display preference',()=>{
 const slots=validatePolyrhythmCycle(POLYRHYTHM_PRESETS);
 assert.deepEqual(slots.map(s=>[s.ratio.horizontal,s.ratio.vertical,s.rotation.size,s.rotation.skipPercent,s.rotation.steps]),[
  [4,8,2,0,1],[4,8,4,0,2],[4,8,3,1,1]
 ]);
 const settings=defaultWorkspaceSettings();
 slots[1]={ratio:{horizontal:3,vertical:11},rotation:{size:4,skipPercent:8,steps:3},blendSharedBeat:false,sortAware:true,sortAllowance:43,enabled:true};
 settings.cycles.polyrhythm=slots;
 assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).cycles.polyrhythm,slots);
 assert.throws(()=>validatePolyrhythmCycle(slots.slice(1)),/Invalid Polyrhythm cycle/);
});

test('cycle membership is independent of editable slots and requires one enabled slot',()=>{
 const slots=validatePolyrhythmCycle(POLYRHYTHM_PRESETS);
 const settings=defaultWorkspaceSettings();
 settings.cycles.polyrhythm=slots;
 slots[0].enabled=false;
 slots[2].enabled=false;
 slots[0].rotation.size=7;
 const restored=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).cycles.polyrhythm;
 assert.deepEqual(restored.map(slot=>slot.enabled),[false,true,false]);
 assert.equal(restored[0].rotation.size,7);
 slots[1].enabled=false;
 assert.throws(()=>validatePolyrhythmCycle(slots),/needs an enabled slot/);
 for(const slot of slots) delete slot.enabled;
 assert.deepEqual(validatePolyrhythmCycle(slots).map(slot=>slot.enabled),[true,true,true]);
});

test('legacy slots move with their symbols and only the previous factory values change',()=>{
 const [first,weave,echoes]=validatePolyrhythmCycle(POLYRHYTHM_PRESETS);
 const formerWeave={ratio:{horizontal:5,vertical:8},rotation:{size:2,skipPercent:0,steps:2},blendSharedBeat:true};
 const legacy=[{...first},{...echoes},formerWeave];
 for(const slot of legacy) delete slot.sortAware;
 assert.deepEqual(validatePolyrhythmCycle(legacy),[first,weave,echoes]);
 formerWeave.rotation.steps=3;
 assert.equal(validatePolyrhythmCycle(legacy)[1].ratio.horizontal,5);
 weave.ratio.horizontal=5;
 assert.equal(validatePolyrhythmCycle([first,weave,echoes])[1].ratio.horizontal,5);
});

test('following palette order checks a proposed turn against its neighbors and round-trips in the engine',()=>{
 const ranks=[0,0,0, 0,1,0, 2,1,0];
 const run=(sortAware,remap)=> {
  const board=ranks.map(k=>({k:remap[k],v:remap[k],isGold:false}));
  const state=restorePolyrhythmState({...createPolyrhythmState(3,undefined,false,undefined,0,sortAware),phase:1});
  runPolyrhythmGeneration(3,board,state);
  assert.equal(state.sortAware??false,sortAware);
  return colors(board);
 };
 assert.deepEqual(run(true,[0,1,2]),run(false,[0,1,2]));
 const original=ranks.map(k=>[1,0,2][k]);
 assert.notDeepEqual(run(false,[1,0,2]),original);
 assert.deepEqual(run(true,[1,0,2]),original);
});

test('soft palette preference restores motion on the banded gradient and saves the random cursor',()=>{
 const n=31;
 const rotation=POLYRHYTHM_PRESETS[1].rotation;
 const initial=Array.from({length:n*n},(_,i)=>({k:i%n,v:i%n,isGold:false,prevK:null}));
 const strict=structuredClone(initial), soft=structuredClone(initial), regular=structuredClone(initial), all=structuredClone(initial);
 const strictState=createPolyrhythmState(n,undefined,false,rotation,0,true);
 const softState=createPolyrhythmState(n,undefined,false,rotation,0,true,{allowance:25,seed:817});
 const regularState=createPolyrhythmState(n,undefined,false,rotation);
 const allState=createPolyrhythmState(n,undefined,false,rotation,0,true,{allowance:100,seed:817});
 for (let turn=0;turn<8;turn++) {
  runPolyrhythmGeneration(n,strict,strictState);
  runPolyrhythmGeneration(n,soft,softState);
  runPolyrhythmGeneration(n,regular,regularState);
  runPolyrhythmGeneration(n,all,allState);
 }
 assert.deepEqual(strict,initial);
 assert.notDeepEqual(soft,initial);
 assert.deepEqual(all,regular);
 assert.notEqual(softState.sortRandom,817);
 const checkpoint=restorePolyrhythmState(JSON.parse(JSON.stringify(softState)));
 const resumed=structuredClone(soft);
 for (let turn=0;turn<13;turn++) {
  runPolyrhythmGeneration(n,soft,softState);
  runPolyrhythmGeneration(n,resumed,checkpoint);
 }
 assert.deepEqual(soft,resumed);
 assert.deepEqual(softState,checkpoint);
 assert.throws(()=>restorePolyrhythmState({...checkpoint,sortRandom:-1}),/Invalid Polyrhythm sort chance/);
});

test('a 3×3 block advances two steps around its perimeter and keeps its center and protected neighbors',()=>{
 const board=makeBoard(7);
 board[3].isGold=true;
 const rotation={...DEFAULT_POLYRHYTHM_ROTATION,size:3,direction:'counterclockwise',steps:2};
 const state={...createPolyrhythmState(7,undefined,false,rotation),phase:1};
 runPolyrhythmGeneration(7,board,state);
 assert.deepEqual([0,1,2,7,8,9,14,15,16].map(i=>board[i].k),[2,9,16,1,8,15,0,7,14]);
 assert.deepEqual([3,4,5,10,11,12,17,18,19].map(i=>board[i].k),[3,4,5,10,11,12,17,18,19]);
 assert.deepEqual(board.filter((_,i)=>i%7===6).map(t=>t.k),[6,13,20,27,34,41,48]);
 assert(board.every(tile=>tile.v===tile.k+.25));
});

test('skip probability can disable all turns and a recorded random cursor reproduces partial turns',()=>{
 const n=15, initial=makeBoard(n);
 const rotation={...DEFAULT_POLYRHYTHM_ROTATION,size:3,skipPercent:50,steps:3};
 const state={...createPolyrhythmState(n,undefined,false,rotation,2026),phase:1};
 const unchanged=structuredClone(initial);
 runPolyrhythmGeneration(n,unchanged,{...state,rotation:{...rotation,skipPercent:100}});
 assert.deepEqual(unchanged,initial);
 assert.throws(()=>restorePolyrhythmState({...state,rotationRandom:undefined}),/rotation seed/);
 const first=structuredClone(initial);
 runPolyrhythmGeneration(n,first,state);
 const changed=first.filter((tile,i)=>tile.k!==initial[i].k).length;
 assert(changed>0&&changed<25*8);
 const second=structuredClone(first), restored=restorePolyrhythmState(JSON.parse(JSON.stringify(state)));
 for(let step=0;step<20;step++){
  runPolyrhythmGeneration(n,first,state);
  runPolyrhythmGeneration(n,second,restored);
 }
 assert.deepEqual(first,second);
 assert.deepEqual(state,restored);
 assert.deepEqual(colors(first).sort((a,b)=>a-b),colors(initial));
 for (const invalid of [{size:1},{steps:0},{skipPercent:101},{direction:'up'}]) {
  assert.throws(()=>validatePolyrhythmRotation({...rotation,...invalid}),/block rotation/);
 }
});

test('vertical and shared beats capture prior colors without changing the board or phase',()=>{
 const n=5;
 assert.deepEqual(createPolyrhythmState(n).ratio,{horizontal:4,vertical:8});
 for(const [ratio,period] of [[undefined,1],[{horizontal:3,vertical:4},3]]){
  const baseline=makeBoard(n), rendering=structuredClone(baseline);
  const baselineState=createPolyrhythmState(n,ratio), displayState=restorePolyrhythmState(baselineState);
  const previous=new Int32Array(n*n).fill(-1);
  for(let beat=1;beat<=12;beat++){
   const captures=beat%period===0;
   const expectedBuffer=captures?colors(rendering):Array.from(previous);
   assert.equal(runPolyrhythmGeneration(n,rendering,displayState,previous),captures);
   runPolyrhythmGeneration(n,baseline,baselineState);
   assert.deepEqual(Array.from(previous),expectedBuffer);
   assert.deepEqual(rendering,baseline);
   assert.deepEqual(displayState,baselineState);
  }
 }
});

test('coordinated motion preserves a circular gradient across repeated shared beats when enabled',()=>{
 const n=249, center=(n-1)/2, ratio={horizontal:4,vertical:8};
 const initial=Array.from({length:n*n},(_,i)=>{
  const rank=Math.max(0,263-Math.floor(3*Math.hypot(i%n-center,Math.floor(i/n)-center)));
  return {k:rank,v:rank,isGold:false,prevK:null};
 });
 function variation(board){
  let total=0;
  for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
   const i=y*n+x;
   total+=Math.abs(board[i].k-board[i+1].k)+Math.abs(board[i].k-board[i+n].k);
  }
  return total;
 }
 const coordinated=structuredClone(initial), original=structuredClone(initial);
 const coordinatedState=createPolyrhythmState(n,ratio,true);
 const originalState=restorePolyrhythmState({version:1,n,ratio,phase:0});
 assert.equal(coordinatedState.coordinated,true);
 assert.deepEqual(createPolyrhythmState(n,ratio),originalState);
 for(let i=0;i<60;i++){
  runPolyrhythmGeneration(n,coordinated,coordinatedState);
  runPolyrhythmGeneration(n,original,originalState);
 }
 assert.notDeepEqual(colors(coordinated),colors(initial));
 assert(variation(coordinated)<2*variation(initial));
 assert(variation(coordinated)<variation(original));
});

test('optional stagger rotates alternate blocks across two beats and resumes the pending group', () => {
 const n=4, ratio={horizontal:4,vertical:8};
 const board=makeBoard(n), state=createPolyrhythmState(n,ratio,false,undefined,0,false,{staggerRotation:true});
 runPolyrhythmGeneration(n,board,state);
 const beforeTurn=colors(board);
 runPolyrhythmGeneration(n,board,state);
 assert.deepEqual(colors(board).map((k,i)=>k!==beforeTurn[i]),
  [true,true,false,false,true,true,false,false,false,false,true,true,false,false,true,true]);
 assert.equal(state.pendingRotation,true);

 const resumed=restorePolyrhythmState(JSON.parse(JSON.stringify(state)));
 const copy=structuredClone(board);
 runPolyrhythmGeneration(n,copy,resumed);
 assert.equal(resumed.pendingRotation,undefined);
 for(let i=0;i<13;i++)runPolyrhythmGeneration(n,board,state);
 for(let i=0;i<12;i++)runPolyrhythmGeneration(n,copy,resumed);
 assert.deepEqual(board,copy);
 assert.deepEqual(state,resumed);
 assert.deepEqual(colors(board).sort((a,b)=>a-b),beforeTurn.sort((a,b)=>a-b));
});

test('equal beats still alternate block groups and persist a four-beat phase', () => {
 const n=4, ratio={horizontal:4,vertical:4};
 const staggered=makeBoard(n), standard=makeBoard(n);
 const state=createPolyrhythmState(n,ratio,false,undefined,0,false,{staggerRotation:true});
 const reference=createPolyrhythmState(n,ratio);
 for(let i=0;i<4;i++){
  runPolyrhythmGeneration(n,staggered,state);
  assert.deepEqual(restorePolyrhythmState(state),state);
  if(i%2===1){
   runPolyrhythmGeneration(n,standard,reference);
   assert.deepEqual(staggered,standard);
  }
 }
});

test('both optional switches default off and round-trip independently in a cycle slot', () => {
 const defaults=validatePolyrhythmCycle(POLYRHYTHM_PRESETS);
 assert(defaults.every(slot=>!slot.reduceFlicker&&!slot.staggerRotation));
 const slots=defaults.map((slot,i)=>({...slot,...(i===0 ? {reduceFlicker:true} : i===1 ? {staggerRotation:true} : {})}));
 const settings={...defaultWorkspaceSettings()};
 settings.cycles={...settings.cycles,polyrhythm:slots};
 assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).cycles.polyrhythm,slots);
});
