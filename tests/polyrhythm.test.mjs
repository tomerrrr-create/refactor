import test from 'node:test';
import assert from 'node:assert/strict';
import {createPolyrhythmState,restorePolyrhythmState,runPolyrhythmGeneration,validatePolyrhythmRatio,
 DEFAULT_POLYRHYTHM_ROTATION,DEFAULT_POLYRHYTHM_BLOCK_GROUPS,polyrhythmUnifiedBlockGroup,polyrhythmGroupRotation,resolvePolyrhythmBlockGroups,POLYRHYTHM_PRESETS,POLYRHYTHM_CYCLE,POLYRHYTHM_PALETTE_TONES,validatePolyrhythmCycle,validatePolyrhythmRotation,polyrhythmRotationPeriod} from '../js/simulations/polyrhythm.js';
import {defaultWorkspaceSettings,deserializeWorkspaceSettings,serializeWorkspaceSettings} from '../js/workspace-settings.js';

const makeBoard = n => Array.from({length:n*n}, (_,k)=>({k,v:k+.25,isGold:false,prevK:null}));
const colors = board => board.map(tile=>tile.k);

test('centering preserves complete blocks and the one-cell remainder on a 249-wide board',()=>{
 const n=249;
 for (const blockRotationOnly of [true,false]) {
  for (const disableShift of [true,false]) {
   for (const size of [8,17]) {
    for (const shifted of [false,true]) {
     const rotation={...DEFAULT_POLYRHYTHM_ROTATION,size,disableShift};
     const makeState=centerBlocks=>{
      const state=createPolyrhythmState(n,undefined,false,rotation,0,undefined,undefined,{blockRotationOnly,centerBlocks});
      state.phase=polyrhythmRotationPeriod(state)*(shifted ? 2 : 1)-1;
      return state;
     };
     const centered=makeBoard(n),legacy=makeBoard(n);
     runPolyrhythmGeneration(n,centered,restorePolyrhythmState(makeState(true)));
     runPolyrhythmGeneration(n,legacy,restorePolyrhythmState(makeState(false)));
     if (size===8) assert.deepEqual(centered,legacy);
     else {
      const offset=shifted && !disableShift ? 6 : 5;
      const end=offset+14*size;
      const middle=Math.floor(size/2);
      for (let i=0;i<centered.length;i++) {
       const x=i%n,y=Math.floor(i/n);
       const inside=x>=offset && x<end && y>=offset && y<end;
       const fixedCenter=(x-offset)%size===middle && (y-offset)%size===middle;
       assert.equal(centered[i].k!==i,inside && !fixedCenter);
      }
      assert.notDeepEqual(centered,legacy);
     }
    }
   }
  }
 }
});

test('centered block state and profile preference survive serialization independently',()=>{
 const settings=defaultWorkspaceSettings();
 assert.equal(settings.polyrhythmCenterBlocks??false,false);
 settings.polyrhythmCenterBlocks=true;
 assert.equal(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).polyrhythmCenterBlocks,true);
 const state=createPolyrhythmState(249,undefined,false,{...DEFAULT_POLYRHYTHM_ROTATION,size:17},0,undefined,undefined,{centerBlocks:true});
 assert.deepEqual(restorePolyrhythmState(JSON.parse(JSON.stringify(state))),state);
 const {centerBlocks,...legacy}=state;
 assert.deepEqual(restorePolyrhythmState(legacy),legacy);
 assert.throws(()=>restorePolyrhythmState({...state,centerBlocks:'true'}),/Invalid Polyrhythm state/);
});

test('wide perimeters use extra rows both for the mean and for color changes',()=>{
 const n=7;
 const rotation={...DEFAULT_POLYRHYTHM_ROTATION,size:4,disableShift:true};
 const initial=makeBoard(n).map((tile,i)=>{
  const x=i%n,y=Math.floor(i/n);
  const k=x>5||y>5 ? 0 : x>0&&x<5&&y>0&&y<5 ? 5 : 6;
  return {...tile,k,v:k};
 });
 const run=(perimeterWidth,source=initial)=>{
  const board=structuredClone(source);
  const state=createPolyrhythmState(n,undefined,false,rotation,0,'linear','cycle',
      {centerBlocks:true,blockRotationOnly:true,perimeterWidth});
  state.phase=1;
  const replay=restorePolyrhythmState(JSON.parse(JSON.stringify(state)));
  assert.equal(replay.perimeterWidth,perimeterWidth===1 ? undefined : perimeterWidth);
  runPolyrhythmGeneration(n,board,replay,null,10);
  return board;
 };
 const narrow=run(1),wide=run(2);
 assert.equal(narrow[n+1].k,6,'immediate perimeter has a higher mean');
 assert.equal(wide[n+1].k,5,'wider perimeter lowers the outside mean');
 assert.equal(narrow[3*n+6].k,0,'outside the narrow perimeter');
 assert.equal(wide[3*n+6].k,9,'the second outside row is changed once');
 assert.deepEqual(run(4),wide,'the wider ring clips at the board edge');
 assert.throws(()=>restorePolyrhythmState({...createPolyrhythmState(n),perimeterWidth:5}),/Invalid Polyrhythm state/);
});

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
 assert.deepEqual(restored.cycles.polyrhythm[0],{ratio,rotation:{size:5,skipPercent:30,steps:2},blendSharedBeat:false,reduceFlicker:false,smoothTransition:false,rotationFramesOnly:true,enabled:true});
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

test('rotation only skips pair exchanges and resumes at the recorded shifted partition',()=>{
 const n=11;
 const rotation={...DEFAULT_POLYRHYTHM_ROTATION,size:4};
 const board=makeBoard(n), initial=structuredClone(board);
 const ratio={horizontal:3,vertical:7};
 const state=createPolyrhythmState(n,ratio,false,rotation,0,undefined,undefined,{blockRotationOnly:true});
 const previousColors=new Int32Array(board.length);
 assert.equal(polyrhythmRotationPeriod(state),2);
 assert.equal(runPolyrhythmGeneration(n,board,state,previousColors),false);
 assert.deepEqual(board,initial);
 assert.equal(runPolyrhythmGeneration(n,board,state,previousColors),true);
 assert.equal(board[1].k,initial[0].k);
 assert.deepEqual([...previousColors],colors(initial));
 assert.equal(board[n*4+n-1].k,initial[n*4+n-1].k);

 const replay=restorePolyrhythmState(JSON.parse(JSON.stringify(state)));
 const replayBoard=structuredClone(board);
 assert.equal(replay.blockRotationOnly,true);
 assert.deepEqual(replay.ratio,ratio);
 const afterFirstTurn=structuredClone(board);
 assert.equal(runPolyrhythmGeneration(n,board,state),false);
 assert.deepEqual(board,afterFirstTurn);
 assert.equal(runPolyrhythmGeneration(n,board,state),true);
 assert.equal(board[n+2].k,afterFirstTurn[n+1].k);
 assert.deepEqual(board.slice(0,n),afterFirstTurn.slice(0,n));

 runPolyrhythmGeneration(n,replayBoard,replay);
 runPolyrhythmGeneration(n,replayBoard,replay);
 assert.deepEqual(replayBoard,board);
 assert.deepEqual(replay,state);
 assert.throws(()=>restorePolyrhythmState({...replay,phase:4}),/Invalid Polyrhythm state/);
 assert.throws(()=>restorePolyrhythmState({...replay,blockRotationOnly:1}),/Invalid Polyrhythm state/);
});

test('single-cell blocks color the edges on alternate turns without moving cells',()=>{
 const rotation={...DEFAULT_POLYRHYTHM_ROTATION,size:1};
 const board=makeBoard(3);
 for (const tile of board) tile.k=tile.v=4;
 for (const index of [0,2,6,8]) board[index].k=board[index].v=0;
 board[8].isGold=true;
 const originalTiles=[...board];
 const state=createPolyrhythmState(3,undefined,false,rotation,0,'linear','blockSingle',{blockRotationOnly:true,paletteAlternate:true});
 for (let generation=0;generation<3;generation++) runPolyrhythmGeneration(3,board,state,undefined,8);
 assert.deepEqual(colors(board),[0,4,0,4,4,4,0,4,0]);
 const replay=restorePolyrhythmState(JSON.parse(JSON.stringify(state)));
 const replayBoard=structuredClone(board);
 runPolyrhythmGeneration(3,board,state,undefined,8);
 runPolyrhythmGeneration(3,replayBoard,replay,undefined,8);
 assert.deepEqual(board,replayBoard);
 assert.deepEqual(state,replay);
 assert.equal(board[0].k,1);
 assert.equal(board[2].k,1);
 assert.equal(board[6].k,1);
 assert.equal(board[8].k,0);
 assert(originalTiles.every((tile,index)=>board[index]===tile));
});

test('manual shift preferences survive replay and override the size-based default',()=>{
 const rotation={...DEFAULT_POLYRHYTHM_ROTATION,size:1,disableShift:false};
 const board=makeBoard(3);
 for (const tile of board) tile.k=tile.v=4;
 for (const index of [0,2,6,8]) board[index].k=board[index].v=0;
 const state=restorePolyrhythmState(JSON.parse(JSON.stringify({
    ...createPolyrhythmState(3,undefined,false,rotation,0,'linear','blockSingle',{blockRotationOnly:true,paletteAlternate:true}),
    phase:3
 })));
 assert.equal(state.rotation.disableShift,false);
 runPolyrhythmGeneration(3,board,state,undefined,8);
 assert.deepEqual([board[0].k,board[2].k,board[6].k,board[8].k],[0,0,0,1]);

 const larger=makeBoard(3);
 const unshifted=createPolyrhythmState(3,undefined,false,{...DEFAULT_POLYRHYTHM_ROTATION,disableShift:true},0,undefined,undefined,{blockRotationOnly:true});
 unshifted.phase=3;
 runPolyrhythmGeneration(3,larger,unshifted);
 assert.deepEqual(colors(larger),[3,0,2,4,1,5,6,7,8]);
});

test('single-cell blocks preserve pair swaps and round-trip as a preset and unified size',()=>{
 const rotation={...DEFAULT_POLYRHYTHM_ROTATION,size:1};
 const state={...createPolyrhythmState(2,undefined,false,rotation),phase:0};
 const board=makeBoard(2);
 runPolyrhythmGeneration(2,board,state);
 assert.deepEqual(colors(board),[2,3,0,1]);
 runPolyrhythmGeneration(2,board,state);
 assert.deepEqual(colors(board),[2,3,0,1]);
 const settings=defaultWorkspaceSettings();
 settings.cycles.polyrhythm=validatePolyrhythmCycle(POLYRHYTHM_PRESETS);
 settings.cycles.polyrhythm[0].rotation={size:1,skipPercent:0,steps:1,disableShift:false};
 settings.polyrhythmUnifiedBlockSize={enabled:true,size:1};
 const saved=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings));
 assert.equal(saved.cycles.polyrhythm[0].rotation.size,1);
 assert.equal(saved.cycles.polyrhythm[0].rotation.disableShift,false);
 assert.deepEqual(saved.polyrhythmUnifiedBlockSize,{enabled:true,size:1});
});

test('each Polyrhythm slot round-trips its own controls and display preference',()=>{
 const slots=validatePolyrhythmCycle(POLYRHYTHM_PRESETS);
 assert.deepEqual(slots.map(s=>[s.ratio.horizontal,s.ratio.vertical,s.rotation.size,s.rotation.skipPercent,s.rotation.steps]),[
  [4,8,8,0,1],[4,8,2,0,1],[4,8,2,0,1],[4,8,8,0,1],[4,8,2,0,1],[4,8,2,0,1],[4,8,1,0,1]
 ]);
 const settings=defaultWorkspaceSettings();
 slots[1]={ratio:{horizontal:3,vertical:11},rotation:{size:4,skipPercent:8,steps:3},blendSharedBeat:false,reduceFlicker:false,smoothTransition:false,rotationFramesOnly:false,blockRotationOnly:true,enabled:true};
 settings.cycles.polyrhythm=slots;
 assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).cycles.polyrhythm,slots);
 assert.throws(()=>validatePolyrhythmCycle(slots.slice(2)),/Invalid Polyrhythm cycle/);
});

test('The Default preset rotates without pair swaps and colors only on alternate turns',()=>{
 const n=17;
 const [standard,weave,echoes,chord]=validatePolyrhythmCycle(POLYRHYTHM_PRESETS);
 assert.deepEqual(weave.ratio,{horizontal:4,vertical:8});
 assert.equal(weave.blockRotationOnly,true);
 assert.equal(echoes.blockRotationOnly,undefined);
 assert.equal(echoes.paletteAlternate,undefined);
 assert.equal(echoes.paletteInfluence,undefined);
 assert.equal(chord.blockRotationOnly,true);
 assert.equal(chord.paletteInfluence,true);
 assert.equal(chord.paletteTone,'repel');
 assert.equal(chord.circularMean,undefined);
 assert.equal(chord.paletteAlternate,undefined);
 for (const key of ['blendSharedBeat','reduceFlicker','smoothTransition','rotationFramesOnly','noIntermediateColors']) {
  assert.equal(chord[key],standard[key],key);
 }
 assert.equal(standard.blockRotationOnly,true);
 assert.equal(standard.rotation.size,8);
 assert.equal(standard.rotation.skipPercent,0);
 assert.equal(standard.rotation.steps,1);
 assert.equal(standard.paletteInfluence,true);
 assert.equal(standard.paletteTone,'cycle');
 assert.equal(standard.paletteAlternate,true);
 assert.equal(standard.circularMean,undefined);

 const board=makeBoard(n);
 const withoutColor=structuredClone(board);
 const rotation=validatePolyrhythmRotation(standard.rotation);
 const state=createPolyrhythmState(n,standard.ratio,false,rotation,123,'linear',standard.paletteTone,standard);
 const comparison=createPolyrhythmState(n,standard.ratio,false,rotation,123,undefined,undefined,standard);
 for (let generation=1;generation<=4;generation++) {
  runPolyrhythmGeneration(n,board,state,null,n*n);
  runPolyrhythmGeneration(n,withoutColor,comparison,null,n*n);
  if (generation<4) assert.deepEqual(board,withoutColor);
 }
 assert.notDeepEqual(colors(board),colors(withoutColor));
 assert.deepEqual(restorePolyrhythmState(JSON.parse(JSON.stringify(state))),state);
});

test('the third Circular preset cycles colors every other turn without moving single-cell blocks',()=>{
 const slots=validatePolyrhythmCycle(POLYRHYTHM_PRESETS);
 const circularCycle=POLYRHYTHM_CYCLE.filter(index=>slots[index].enabledInDualMode);
 const index=circularCycle[2];
 const slot=slots[index];
 assert.equal(POLYRHYTHM_PRESETS[index].name,'chordCircle');
 assert.equal(slot.blockRotationOnly,true);
 assert.equal(slot.paletteTone,'cycle');
 assert.equal(slot.circularMean,undefined);
 assert.equal(slot.paletteAlternate,true);

 const group=DEFAULT_POLYRHYTHM_BLOCK_GROUPS.circles;
 const rotation=polyrhythmGroupRotation(slot,group);
 assert.deepEqual(rotation,{size:1,skipPercent:0,direction:'clockwise',steps:1,disableShift:false});
 const board=makeBoard(3);
 const initial=colors(board);
 const state=createPolyrhythmState(3,slot.ratio,false,rotation,0,'linear',slot.paletteTone,{
  ...slot,presetIndex:index,centerBlocks:group.centerBlocks,perimeterWidth:group.perimeterWidth
 });
 for(let generation=1;generation<=4;generation++){
  runPolyrhythmGeneration(3,board,state,undefined,9);
  if(generation<4) assert.deepEqual(colors(board),initial);
 }
 assert.notDeepEqual(colors(board),initial);
 assert.deepEqual(restorePolyrhythmState(JSON.parse(JSON.stringify(state))),state);

 // An explicitly saved cycle still retains its own slot settings.
 slots[index]={...slot,rotation:{...slot.rotation,size:2},blockRotationOnly:undefined};
 const settings=defaultWorkspaceSettings();
 settings.cycles.polyrhythm=slots;
 const saved=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).cycles.polyrhythm[index];
 assert.equal(saved.rotation.size,2);
 assert.equal(saved.blockRotationOnly,undefined);
});

test('current three-slot exports gain Chord without changing saved settings',()=>{
 const slots=validatePolyrhythmCycle(POLYRHYTHM_PRESETS);
 const previous=slots.slice(0,3);
 Object.assign(previous[2],{enabled:false,paletteTone:'cycle',noIntermediateColors:true});
 previous[0].rotation.steps=4;
 const file='FYI_SETTINGS_V1\n'+JSON.stringify({version:1,settings:{cycles:{polyrhythm:previous}}});
 const imported=deserializeWorkspaceSettings(file).cycles.polyrhythm;
 assert.deepEqual(imported.slice(0,3),previous);
 assert.deepEqual(imported.slice(3),slots.slice(3));
 assert.deepEqual(validatePolyrhythmCycle(slots.slice(0,4)),slots);
});

test('cycle membership is independent of editable slots and requires one enabled slot',()=>{
 const slots=validatePolyrhythmCycle(POLYRHYTHM_PRESETS);
 assert.deepEqual(slots.map(slot=>slot.enabled),[true,true,false,true,false,false,false]);
 assert.deepEqual(POLYRHYTHM_CYCLE.map(index=>POLYRHYTHM_PRESETS[index].name),['weave','standard','chord','weaveCircle','standardCircle','chordCircle','echoes']);
 assert.deepEqual(POLYRHYTHM_CYCLE.filter(index=>slots[index].enabled),[1,0,3]);
 assert.deepEqual(POLYRHYTHM_CYCLE.filter(index=>slots[index].enabledInDualMode),[4,5,6]);
 assert.deepEqual(POLYRHYTHM_CYCLE.map(polyrhythmUnifiedBlockGroup),['squares','squares','squares','circles','circles','circles','squares']);
 assert.deepEqual(POLYRHYTHM_CYCLE.map(index=>{
  const group=DEFAULT_POLYRHYTHM_BLOCK_GROUPS[polyrhythmUnifiedBlockGroup(index)];
  return polyrhythmGroupRotation(slots[index],group).size;
 }),[10,10,10,2,2,1,10]);
 const settings=defaultWorkspaceSettings();
 settings.cycles.polyrhythm=slots;
 slots[0].enabled=false;
 slots[1].enabled=true;
 slots[2].enabled=false;
 slots.slice(3).forEach(slot=>{slot.enabled=false;});
 slots[5].enabledInDualMode=false;
 slots[0].rotation.size=7;
 const restored=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).cycles.polyrhythm;
 assert.deepEqual(restored.map(slot=>slot.enabled),[false,true,false,false,false,false,false]);
 assert.deepEqual(restored.slice(4).map(slot=>slot.enabledInDualMode),[true,false,true]);
 assert.equal(restored[0].rotation.size,7);
 slots[1].enabled=false;
 assert.throws(()=>validatePolyrhythmCycle(slots),/needs an enabled slot/);
 for(const slot of slots) delete slot.enabled;
 assert.deepEqual(validatePolyrhythmCycle(slots).map(slot=>slot.enabled),[true,true,true,true,true,true,true]);
});

test('block groups keep their own controls and retain individual preset sizes and skip rules',()=>{
 const slots=validatePolyrhythmCycle(POLYRHYTHM_PRESETS);
 slots[2].rotation.skipPercent=14;
 const settings=defaultWorkspaceSettings();
 const groups=structuredClone(DEFAULT_POLYRHYTHM_BLOCK_GROUPS);
 assert.deepEqual(resolvePolyrhythmBlockGroups(settings,slots),{
  squares:{enabled:true,size:10,disableShift:false,centerBlocks:true,perimeterWidth:1},
  circles:{enabled:false,size:2,disableShift:false,centerBlocks:true,perimeterWidth:1}
 });
 Object.assign(groups.squares,{size:17,disableShift:true,centerBlocks:true,perimeterWidth:3});
 Object.assign(groups.circles,{enabled:true,size:6,disableShift:false,centerBlocks:false});
 settings.polyrhythmBlockGroups=groups;
 const restored=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings));
 assert.deepEqual(restored.polyrhythmBlockGroups,groups,'older preferences remain readable');
 assert.deepEqual(resolvePolyrhythmBlockGroups(restored,slots),{
  squares:groups.squares,
  circles:{...groups.circles,centerBlocks:true}
 });
 assert.equal(resolvePolyrhythmBlockGroups({...defaultWorkspaceSettings(),polyrhythmCenterBlocks:false},slots).squares.centerBlocks,true);
 assert.deepEqual(polyrhythmGroupRotation(slots[2],groups.squares),{size:17,steps:1,skipPercent:14,disableShift:true,direction:'clockwise'});
 assert.equal(polyrhythmGroupRotation(slots[2],{...groups.squares,enabled:false}).size,2);
 assert.equal(polyrhythmGroupRotation(slots[4],groups.circles).disableShift,false);
 assert.equal(polyrhythmGroupRotation(slots[4],groups.circles).size,6);
 assert.equal(groups.circles.centerBlocks,false);
});

test('legacy slots move with their symbols and only the previous factory values change',()=>{
 const [first,weave,echoes,chord,...circles]=validatePolyrhythmCycle(POLYRHYTHM_PRESETS);
 const formerWeave={ratio:{horizontal:5,vertical:8},rotation:{size:2,skipPercent:0,steps:2},blendSharedBeat:true};
 const legacy=[{...first},{...echoes},formerWeave];
 for(const slot of legacy) delete slot.smoothTransition;
 assert.deepEqual(validatePolyrhythmCycle(legacy),[first,{
  ratio:{horizontal:4,vertical:8},rotation:{size:4,skipPercent:0,steps:2},
  blendSharedBeat:true,reduceFlicker:false,smoothTransition:false,rotationFramesOnly:true,enabled:true
 },echoes,chord,...circles]);
 formerWeave.rotation.steps=3;
 assert.equal(validatePolyrhythmCycle(legacy)[1].ratio.horizontal,5);
 weave.ratio.horizontal=5;
 assert.equal(validatePolyrhythmCycle([first,weave,echoes])[1].ratio.horizontal,5);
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
 for (const invalid of [{size:0},{steps:0},{skipPercent:101},{direction:'up'}]) {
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

test('circle slots default to palette colors only and old display preferences are preserved',()=>{
 const defaults=validatePolyrhythmCycle(POLYRHYTHM_PRESETS);
 assert.deepEqual(defaults.map(slot=>[slot.blendSharedBeat,slot.reduceFlicker,slot.smoothTransition,slot.rotationFramesOnly,slot.noIntermediateColors]),[
  [true,false,false,true,true],[true,false,false,true,true],[true,false,false,true,true],[true,false,false,true,true],
  [false,false,false,false,true],[false,false,false,false,true],[false,false,false,false,true]
 ]);
 const slots=defaults.map((slot,i)=>({...slot,blendSharedBeat:i!==0,smoothTransition:i===0,reduceFlicker:i===2}));
 const settings=defaultWorkspaceSettings();
 settings.cycles.polyrhythm=slots;
 assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).cycles.polyrhythm,slots);
 const combined=defaults.map(({blendSharedBeat,reduceFlicker,smoothTransition,...slot},i)=>({...slot,displayEffects:i===0}));
 assert.deepEqual(validatePolyrhythmCycle(combined),defaults.map((slot,i)=>({...slot,
    blendSharedBeat:i===0,reduceFlicker:i===0,smoothTransition:i===0
 })));
 assert.throws(()=>validatePolyrhythmCycle(slots.map(slot=>({...slot,reduceFlicker:1}))),/cycle slot/);
});

function paletteTurn(ranks, mode, paletteLength=8, tone) {
 const n=Math.sqrt(ranks.length);
 const board=ranks.map(k=>({k,v:k,isGold:false,prevK:null}));
 const state=restorePolyrhythmState({...createPolyrhythmState(n,undefined,false,undefined,0,mode,tone),phase:1});
 runPolyrhythmGeneration(n,board,state,null,paletteLength);
 return colors(board);
}

test('palette influence compares the external ring and moves only the chosen region toward the mean',()=>{
 const higherEdge=[0,7,4, 0,1,4, 4,4,4];
 assert.deepEqual(paletteTurn(higherEdge,'linear'),[1,1,4, 2,6,4, 4,4,4]);
 const lowerEdge=[5,6,1, 7,4,2, 0,1,3];
 assert.deepEqual(paletteTurn(lowerEdge,'linear'),[7,5,2, 4,6,3, 1,2,4]);
 const equal=[1,7,4, 3,5,4, 4,4,4];
 assert.deepEqual(paletteTurn(equal,'linear'),paletteTurn(equal));
});

test('circular mode joins the ends of the palette and ignores an undefined mean',()=>{
 const seam=[2,2,7, 2,2,0, 7,0,7];
 assert.deepEqual(paletteTurn(seam,'linear'),[3,3,7, 3,3,0, 7,0,7]);
 assert.deepEqual(paletteTurn(seam,'circular'),[2,2,0, 2,2,1, 0,1,0]);
 const opposing=[0,4,1, 0,4,1, 1,1,1];
 assert.deepEqual(paletteTurn(opposing,'circular'),paletteTurn(opposing));
});

test('rendering and checkpoints retain active palette mean mode, with one color step per cell',()=>{
 const ranks=Array.from({length:49},(_,i)=>(i*13)%23);
 const standard=paletteTurn(ranks,undefined,23), influenced=paletteTurn(ranks,'linear',23);
 assert.notDeepEqual(influenced,standard);
 assert(influenced.every((rank,index)=>Math.abs(rank-standard[index])<=1));
 const state=createPolyrhythmState(7,undefined,false,undefined,0,'circular');
 assert.deepEqual(restorePolyrhythmState(JSON.parse(JSON.stringify(state))),state);
 assert.throws(()=>restorePolyrhythmState({...state,paletteMean:'unknown'}),/Polyrhythm state/);
 const defaults=validatePolyrhythmCycle(POLYRHYTHM_PRESETS);
 assert.deepEqual(defaults.map(slot=>!!slot.paletteInfluence),[true,true,false,true,true,true,true]);
 assert.deepEqual(defaults.map(slot=>[!!slot.circularMean,slot.paletteTone??'towardMean',!!slot.paletteAlternate]),[
  [false,'cycle',true],[true,'towardMean',true],[false,'single',false],[false,'repel',false],
  [true,'blockFarthest',true],[false,'towardMean',true],[false,'cycle',true]
 ]);
 const settings=defaultWorkspaceSettings();
 settings.cycles.polyrhythm=defaults.map((slot,i)=>i===0?{...slot,paletteInfluence:true,circularMean:true,paletteTone:'single'}:slot);
 assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).cycles.polyrhythm,settings.cycles.polyrhythm);
});


test('cyclic color steps wrap in both directions even with a regular average',()=>{
 assert.deepEqual(paletteTurn([7,0,6, 0,1,6, 6,6,6],'linear',8,'cycle'),
  [1,0,6, 2,1,6, 6,6,6]);
 assert.deepEqual(paletteTurn([5,6,0, 7,4,2, 0,1,3],'linear',8,'cycle'),
  [7,5,7, 4,6,1, 7,0,2]);
});

test('repel moves low ranks back and high ranks forward, wrapping at both ends',()=>{
 const repel=(ranks,mean='linear')=>paletteTurn(ranks,mean,8,'repel');
 assert.deepEqual(repel([7,0,6, 0,1,6, 6,6,6]),[7,6,7, 0,7,7, 7,7,7]);
 assert.deepEqual(repel([5,6,0, 7,4,2, 0,1,3]),[0,6,7, 5,7,1, 7,0,2]);
 assert.deepEqual(repel([2,2,7, 2,2,0, 7,0,7],'circular'),[1,1,0, 1,1,1, 0,1,0]);
 const equal=[1,7,4, 3,5,4, 4,4,4];
 assert.deepEqual(repel(equal),paletteTurn(equal));
 const settings=defaultWorkspaceSettings();
 const slots=validatePolyrhythmCycle(POLYRHYTHM_PRESETS);
 settings.cycles.polyrhythm=slots;
 slots[3].paletteTone='repel';
 assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).cycles.polyrhythm,slots);
 slots[3].paletteTone='cycleForward';
 assert.equal(validatePolyrhythmCycle(slots)[3].paletteTone,'repel');
});

test('single mode changes one eligible tile per turn and restores its deterministic cursor',()=>{
 const ranks=[0,7,4, 0,1,4, 4,4,4];
 const board=ranks.map(k=>({k,v:k,isGold:false,prevK:null}));
 const state={...createPolyrhythmState(3,undefined,false,undefined,0,'linear','single'),phase:1};
 runPolyrhythmGeneration(3,board,state,null,8);
 const rotated=paletteTurn(ranks);
 assert.equal(colors(board).filter((rank,index)=>rank!==rotated[index]).length,1);
 assert.equal(state.paletteTurn,1);
 const resumed=restorePolyrhythmState(JSON.parse(JSON.stringify(state))), other=structuredClone(board);
 for(let i=0;i<21;i++){
    runPolyrhythmGeneration(3,board,state,null,8);
    runPolyrhythmGeneration(3,other,resumed,null,8);
 }
 assert.deepEqual(other,board);
 assert.deepEqual(resumed,state);
});

test('the two block-only modes change an interior tile toward a lower outer mean',()=>{
 const ranks=[7,6,0, 5,4,0, 0,0,0];
 const rotated=paletteTurn(ranks);
 const random=paletteTurn(ranks,'linear',8,'blockSingle');
 const farthest=paletteTurn(ranks,'linear',8,'blockFarthest');
 const changes=random.map((rank,index)=>rank!==rotated[index]?index:-1).filter(index=>index!==-1);
 assert.equal(changes.length,1);
 assert([0,1,3,4].includes(changes[0]));
 assert.equal(random[changes[0]],rotated[changes[0]]-1);
 assert.deepEqual(farthest,rotated.map(rank=>rank===7?6:rank));
 const wrapped=[7,7,0, 7,7,0, 0,0,0];
 assert.equal(paletteTurn(wrapped,'circular',8,'blockFarthest').filter(rank=>rank===7).length,3);
});

test('alternate color beats apply to every mode and keep rotations and replay deterministic',()=>{
 const ranks=[3,1,0, 0,6,7, 0,7,5];
 for(const tone of POLYRHYTHM_PALETTE_TONES){
  const board=ranks.map(k=>({k,v:k,isGold:false,prevK:null}));
  const pure=structuredClone(board);
  const state={...createPolyrhythmState(3,undefined,false,undefined,0,'linear',tone,{paletteAlternate:true}),phase:1};
  const pureState={...createPolyrhythmState(3),phase:1};
  runPolyrhythmGeneration(3,board,state,null,8);
  runPolyrhythmGeneration(3,pure,pureState,null,8);
  assert.deepEqual(board,pure,tone);
  const resumed=restorePolyrhythmState(JSON.parse(JSON.stringify(state)));
  const replay=structuredClone(board);
  for(let i=0;i<2;i++){
   runPolyrhythmGeneration(3,board,state,null,8);
   runPolyrhythmGeneration(3,pure,pureState,null,8);
   runPolyrhythmGeneration(3,replay,resumed,null,8);
  }
  assert.notDeepEqual(board,pure,tone);
  assert.deepEqual(replay,board,tone);
  assert.deepEqual(resumed,state,tone);
 }
 const settings=defaultWorkspaceSettings();
 const slots=validatePolyrhythmCycle(POLYRHYTHM_PRESETS);
 Object.assign(slots[0],{paletteInfluence:true,paletteTone:'blockFarthest',paletteAlternate:true});
 settings.cycles.polyrhythm=slots;
 assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).cycles.polyrhythm,slots);
});


test('rotation-only display follows the shared-turn period and is a per-slot option',()=>{
 assert.equal(polyrhythmRotationPeriod(createPolyrhythmState(249)),2);
 assert.equal(polyrhythmRotationPeriod(createPolyrhythmState(249,{horizontal:3,vertical:6})),2);
 assert.equal(polyrhythmRotationPeriod(createPolyrhythmState(249,{horizontal:4,vertical:7})),28);
 const settings=defaultWorkspaceSettings();
 const slots=validatePolyrhythmCycle(POLYRHYTHM_PRESETS);
 assert.deepEqual(slots.map(slot=>slot.rotationFramesOnly),[true,true,true,true,false,false,false]);
 assert(slots.every(slot=>slot.noIntermediateColors));
 delete slots[0].noIntermediateColors;
 slots[1].rotationFramesOnly=false;
 settings.cycles.polyrhythm=slots;
 assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).cycles.polyrhythm,slots);
 assert.equal(createPolyrhythmState(249).rotationFramesOnly,undefined);
 assert.equal(createPolyrhythmState(249).noIntermediateColors,undefined);
 assert.throws(()=>validatePolyrhythmCycle(slots.map(slot=>({...slot,noIntermediateColors:'true'}))),/cycle slot/);
});

test('dual Polyrhythm recordings preserve the shortcut identity with their effective engine rules',()=>{
 const state=createPolyrhythmState(21,undefined,false,{...DEFAULT_POLYRHYTHM_ROTATION,size:1,disableShift:true});
 const recorded={...state,presetIndex:5};
 assert.deepEqual(restorePolyrhythmState(JSON.parse(JSON.stringify(recorded))),recorded);
 assert.deepEqual(restorePolyrhythmState(state),state);
 assert.throws(()=>restorePolyrhythmState({...recorded,presetIndex:7}),/Invalid Polyrhythm state/);
});
