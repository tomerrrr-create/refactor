import test from 'node:test';
import assert from 'node:assert/strict';
import {createPulseState,restorePulseState,pulseOrdinals,pulseTypes,pulseCollisionAdvance,runPulseSparksGeneration,PULSE_INTERVAL,LOTUS_TRAIL_VERSION,DEFAULT_PULSE_RULES,FORMER_INTERACTIONS_CONTROLS,FORMER_PULSE_CONTROL_DEFAULTS,PULSE_RECORDED_PRESETS as PULSE_PRESETS,PULSE_PRESETS as ACTIVE_PULSE_PRESETS,validatePulseRules,validatePulseSnapshot,createPulseCycle,validatePulseCycle,PULSE_PRESET_CYCLE,INITIAL_PULSE_RULES,PULSE_CYCLE_VERSION,pulseSnapshotCycleIndex,validatePulsePreferences} from '../js/simulations/pulse-sparks.js';
import {runSpiralGeneration} from '../js/simulations/spiral.js';
import {PALETTES} from '../js/data/palettes.js';
import {sortColorsArray,SORT_MODES} from '../js/colors.js';
import {defaultWorkspaceSettings,defaultSimulationPreferences,serializeWorkspaceSettings,deserializeWorkspaceSettings} from '../js/workspace-settings.js';
import {validateProfileSnapshot} from '../js/profile-state.js';
import {createPulseControlPresets,pulsePresetControls,validatePulseControlPresets} from '../js/pulse-control-presets.js';
import {pulseSlotControls,rememberPulseNamedPreset} from '../js/simulations/pulse-sparks.js';
const palette=['#000000','#ffffff','#e31324','#238e35','#1832c8','#f7dd29','#a81fc1','#13bccb','#5b2931','#80d25b','#ed9253','#7e7e7e'];
const originalRules=validatePulseRules({mixed:1});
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

test('square sources use perfect-square ranks and can combine with the other families',()=>{
 for(const [length,count] of [[23,4],[64,8],[264,16]]) {
  const ranks=[...pulseTypes(length,'square').entries()].filter(([,type])=>type).map(([rank])=>rank);
  assert.deepEqual(ranks,Array.from({length:count},(_,index)=>(index+1)**2));
 }
 for(const [mode,types] of Object.entries({
  both:[2,3,0,2], 'prime-square':[4,1,4,4], 'fibonacci-square':[6,2,4,6], all:[6,3,4,6]
 })){
  const ordinals=pulseTypes(264,mode);
  assert.deepEqual([1,2,4,144].map(rank=>ordinals[rank]),types);
 }
 const colors=Array.from({length:264},(_,rank)=>'#'+rank.toString(16).padStart(6,'0'));
 const tiles=Array.from({length:17*17},(_,index)=>tile(index%colors.length));
 const rules={...DEFAULT_PULSE_RULES,sourceMode:'square',offsetMode:'off',emissionInterval:1,squareImpact:-2};
 const {state}=runPulseSparksGeneration(17,tiles,colors,undefined,rules);
 assert.deepEqual(new Set(state.front.map(wave=>tiles[wave[0]].k+1)),new Set(Array.from({length:16},(_,i)=>(i+1)**2)));
 assert(state.front.every(wave=>wave[3]===4));
 assert.throws(()=>validatePulseRules({...rules,squareImpact:133}));
 const settings=defaultWorkspaceSettings();
 settings.rules.pulseSparks=rules;
 settings.cycles.pulseSparks=createPulseCycle(rules);
 const restored=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings));
 assert.equal(restored.rules.pulseSparks.sourceMode,'both');
 assert(!Object.hasOwn(restored.rules.pulseSparks,'squareImpact'));
 assert.deepEqual(restored.cycles.pulseSparks.slots[0],ACTIVE_PULSE_PRESETS.interactions);
});

test('an arriving square pulse uses the square impact, including after the source is switched off',()=>{
 for(const singlePointCollisions of [false,true]) {
  const {n,board,state}=collisionFixture();
  state.front=[[11,51,5,4],[13,72,5,6]];
  const rules={...DEFAULT_PULSE_RULES,sourceMode:'prime',squareImpact:-2,singlePointCollisions};
  const saved=validatePulseSnapshot(JSON.parse(JSON.stringify({pulseVersion:1,rules,state})));
  assert.deepEqual(saved.state.front,state.front);
  assert.equal(pulseCollisionAdvance(1,4,rules),-2);
  assert.equal(pulseCollisionAdvance(2,4,DEFAULT_PULSE_RULES),1);
  runPulseSparksGeneration(n,board,palette,saved.state,saved.rules);
  assert.equal(board[12].k,1);
 }
});

test('emitting cells optionally advance once, retaining the wave type and cooldown',()=>{
 const colors=[...palette,'#222222'];
 const base={...DEFAULT_PULSE_RULES,offsetMode:'off',emissionInterval:1,emissionCooldown:60};
 for (const [rank,isGold,enabled,expected,type] of [
  [2,false,true,3,3],
  [12,false,true,0,3],
  [2,false,false,2,3],
  [3,false,true,3,0],
  [2,true,true,2,0]
 ]){
  const board=[tile(rank,isGold)];
  const rules={...base,advanceOnEmission:enabled};
  const first=runPulseSparksGeneration(1,board,colors,null,rules).state;
  assert.equal(board[0].k,expected);
  assert.equal(board[0].v,expected);
  assert.equal(first.front[0]?.[3]??0,type);
  assert.equal(first.emissionCooldowns?.[0]??0,type?60:0);
  runPulseSparksGeneration(1,board,colors,first,rules);
  assert.equal(board[0].k,expected);
 }
 const rules={...base,advanceOnEmission:true};
 assert.equal(INITIAL_PULSE_RULES.advanceOnEmission,true);
 assert.equal(validatePulseRules({}).advanceOnEmission,false);
 assert.throws(()=>validatePulseRules({advanceOnEmission:1}));
 assert(!Object.hasOwn(createPulseCycle(rules).slots[0],'advanceOnEmission'));
 const settings=defaultWorkspaceSettings();
 settings.rules.pulseSparks=rules;
 assert.equal(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).rules.pulseSparks.advanceOnEmission,true);
 assert.equal(validatePulseSnapshot({pulseVersion:1,rules,state:createPulseState(1)}).rules.advanceOnEmission,true);
});

test('emission limiting is opt-in, deterministic and only charges cells that emit',()=>{
 const n=32, count=n*n;
 const base={...DEFAULT_PULSE_RULES,sourceMode:'fibonacci',offsetMode:'off',emissionInterval:1,emissionCooldown:60,advanceOnEmission:true};
 const rules={...base,limitEmissions:true};
 assert.equal(INITIAL_PULSE_RULES.limitEmissions,false);
 assert.equal(validatePulseRules({}).limitEmissions,false);
 assert.equal(validatePulseRules({limitEmissions:true}).emissionLimit,500);
 for (const value of [0,-1,1.5,'250',Number.MAX_SAFE_INTEGER+1]){
  assert.throws(()=>validatePulseRules({emissionLimit:value}));
 }
 assert.throws(()=>validatePulseRules({limitEmissions:1}));
 assert.throws(()=>validatePulseSnapshot({pulseVersion:1,rules,state:createPulseState(n)}),/seed/);
 assert(!Object.hasOwn(createPulseCycle(rules).slots[0],'limitEmissions'));
 const settings=defaultWorkspaceSettings();
 settings.rules.pulseSparks=rules;
 assert.equal(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).rules.pulseSparks.limitEmissions,true);
 const seeded=createPulseState(n,12031);
 function run(options, eligible=count, state=seeded) {
  return runPulseSparksGeneration(n,Array.from({length:count},(_,i)=>tile(i<eligible?0:3)),palette,state,options);
 }
 for(const eligible of [499,500]){
  assert.deepEqual(run(rules,eligible),run(base,eligible));
 }
 assert.equal(run(base).state.front.length,count);
 const limited=run(rules);
 assert(limited.state.front.length>=440&&limited.state.front.length<=560);
 assert.deepEqual(limited,run(rules));
 assert.equal(run({...base,emissionLimit:100}).state.front.length,count);
 assert.deepEqual(run({...rules,emissionLimit:500}),limited);
 const custom=run({...rules,emissionLimit:200});
 assert(custom.state.front.length>=160&&custom.state.front.length<=240);
 assert(custom.state.front.every(([index])=>limited.state.front.some(([original])=>original===index)));
 assert.equal(validatePulseSnapshot({pulseVersion:1,rules:{...rules,emissionLimit:200},state:custom.state}).rules.emissionLimit,200);
 assert.notDeepEqual(limited.state.front,run(rules,count,createPulseState(n,12032)).state.front);
 const emitted=new Set(limited.state.front.map(([index])=>index));
 for(let i=0;i<count;i++){
  assert.equal(limited.board[i].k,emitted.has(i)?1:0);
  assert.equal(limited.state.emissionCooldowns[i],emitted.has(i)?60:0);
 }
 const snapshot=validatePulseSnapshot(JSON.parse(JSON.stringify({pulseVersion:1,rules,state:limited.state})));
 assert.equal(snapshot.rules.limitEmissions,true);
 assert.deepEqual(
  runPulseSparksGeneration(n,structuredClone(limited.board),palette,snapshot.state,snapshot.rules),
  runPulseSparksGeneration(n,structuredClone(limited.board),palette,limited.state,rules)
 );
});

test('an automatic funnel target follows the palette and a manual target survives changes and replay',()=>{
 const n=16, state=createPulseState(n,88120);
 const board=Array.from({length:n*n},()=>tile(0));
 const rules={...DEFAULT_PULSE_RULES,sourceMode:'square',emissionInterval:1,limitEmissions:true,emissionLimit:null};
 const manual={...rules,emissionLimit:17};
 const run=(length,settings,runtime=state)=>runPulseSparksGeneration(n,structuredClone(board),Array(length).fill('#000000'),runtime,settings);
 for(const [length,expected] of [[20,10],[23,10],[64,10],[65,20],[264,20]]){
  const automatic=run(length,rules);
  assert.deepEqual(automatic,run(length,{...rules,emissionLimit:expected}));
  assert.notDeepEqual(automatic.state.front,run(length,manual).state.front);
  assert.deepEqual(run(length,manual),run(23,manual),'a manual target applies across palette sizes');
  const snapshot=validatePulseSnapshot(JSON.parse(JSON.stringify({pulseVersion:1,rules,state})));
  assert.equal(snapshot.rules.emissionLimit,null);
  assert.deepEqual(run(length,snapshot.rules,snapshot.state),automatic);
 }
 const {emissionLimit,...olderRules}=rules;
 assert.equal(validatePulseSnapshot({pulseVersion:1,rules:olderRules,state}).rules.emissionLimit,500);
 const settings=defaultWorkspaceSettings();
 settings.cycles.pulseSparks=createPulseCycle();
 settings.rules.pulseSparks=validatePulsePreferences(manual);
 const loaded=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings));
 assert.equal(loaded.rules.pulseSparks.emissionLimit,17);
 assert(loaded.cycles.pulseSparks.slots.every(slot=>!Object.hasOwn(slot,'emissionLimit')));
});

test('four personal control presets round-trip independently of Sources and Impact',()=>{
 const settings=defaultWorkspaceSettings(), presets=createPulseControlPresets();
 assert.equal(presets.slots.length,4);
 assert.equal(presets.index,0);
 const first=pulsePresetControls(INITIAL_PULSE_RULES);
 assert.deepEqual(first,{emissionJitter:true,collisionSpread:true,limitEmissions:false,advanceOnEmission:true,
  colorRecovery:true,singlePointCollisions:false,emissionCooldown:60,fibonacciImpact:false});
 const previousFirst=pulsePresetControls(FORMER_PULSE_CONTROL_DEFAULTS);
 const previousSecond={...previousFirst,collisionSpread:true,advanceOnEmission:true};
 const second={...previousFirst,advanceOnEmission:true};
 const formerThird={...previousSecond,colorRecovery:true,singlePointCollisions:false};
 const fourth={...previousFirst,advanceOnEmission:true,colorRecovery:true};
 const third={...fourth,limitEmissions:true,collisionSpread:true,emissionLimit:50};
 const oldFourth={...second,fibonacciImpact:true,limitEmissions:true,emissionLimit:20,collisionSpread:true};
 assert.deepEqual(presets.slots,[{...first,collisionNeighborMode:'all'},second,third,fourth]);
 const oldSecond={...previousFirst,fibonacciImpact:true};
 const versionNine={...presets,version:9,slots:[presets.slots[0],second,fourth,oldFourth]};
 assert.deepEqual(validatePulseControlPresets(versionNine),presets);
 const versionEight={...presets,version:8,index:1,slots:[presets.slots[0],oldSecond,fourth,oldFourth]};
 assert.deepEqual(validatePulseControlPresets(versionEight),{...presets,index:1});
 versionEight.slots[1]={...oldSecond,emissionCooldown:37};
 assert.deepEqual(validatePulseControlPresets(versionEight).slots[1],versionEight.slots[1]);
 const previousBank={version:6,index:1,slots:[{...fourth,collisionNeighborMode:'all'},{...second,emissionCooldown:33},formerThird]};
 assert.deepEqual(validatePulseControlPresets(previousBank),{...presets,index:1,
  slots:[presets.slots[0],previousBank.slots[1],third,fourth]});
 const savedBank={...previousBank,version:7,slots:[...previousBank.slots,{...oldFourth,emissionLimit:47}]};
 savedBank.slots[0]={...fourth,collisionNeighborMode:'farthest'};
 savedBank.slots[2]={...formerThird,emissionCooldown:43};
 const upgradedBank={...savedBank,version:presets.version,slots:[...savedBank.slots]};
 upgradedBank.slots[2]={...savedBank.slots[2],emissionLimit:50};
 assert.deepEqual(validatePulseControlPresets(savedBank),upgradedBank,'personal edits stay in their original positions');
 assert.deepEqual(validatePulseControlPresets({...savedBank,version:presets.version}),upgradedBank);
 const formerStandard={...first,emissionJitter:true,collisionSpread:true,advanceOnEmission:true,
  colorRecovery:true,singlePointCollisions:false};
 const customized={...formerStandard,emissionCooldown:17};
 const older = {index:1,slots:[formerStandard,customized,
  {...formerStandard,collisionSpread:false,limitEmissions:true,singlePointCollisions:true}]};
 assert.deepEqual(validatePulseControlPresets(older),{version:presets.version,index:1,slots:[presets.slots[0],customized,third,fourth]});
 const previous={version:2,index:0,slots:[
  {...formerStandard,colorRecovery:false,singlePointCollisions:true,emissionCooldown:4},
  {...previousFirst,emissionCooldown:4},
  {...formerStandard,limitEmissions:true}
 ]};
 assert.deepEqual(validatePulseControlPresets(previous),presets);
 const formerSecond={...previousFirst,collisionSpread:true};
 const versionThree={version:3,index:0,slots:[previousFirst,formerSecond,formerThird]};
 assert.deepEqual(validatePulseControlPresets(versionThree),presets,'an untouched preset II adopts the current default');
 const customVersionThree={...versionThree,slots:[previousFirst,{...formerSecond,emissionCooldown:32},formerThird]};
 assert.deepEqual(validatePulseControlPresets(customVersionThree).slots[1],customVersionThree.slots[1]);
 const versionFour={version:4,index:0,slots:[previousFirst,previousSecond,formerThird]};
 assert.deepEqual(validatePulseControlPresets(versionFour),presets);
 versionFour.slots[0]={...previousFirst,emissionCooldown:27};
 assert.deepEqual(validatePulseControlPresets(versionFour).slots[0],{...versionFour.slots[0],collisionNeighborMode:'all'});
 const previousInteractions={...pulsePresetControls(FORMER_INTERACTIONS_CONTROLS),collisionNeighborMode:'all'};
 assert.deepEqual(validatePulseControlPresets({version:5,index:0,slots:[previousInteractions,previousSecond,formerThird]}),presets);
 const customFirst={...previousInteractions,collisionNeighborMode:'farthest'};
 const versionFive={version:5,index:1,slots:[customFirst,previousSecond,formerThird]};
 assert.deepEqual(validatePulseControlPresets(versionFive),{version:presets.version,index:1,slots:[customFirst,second,third,fourth]});
 const customSecond={...previousSecond,emissionCooldown:27};
 versionFive.slots[1]=customSecond;
 assert.deepEqual(validatePulseControlPresets(versionFive).slots[1],customSecond);
 assert.equal(createPulseControlPresets(customized).index,null);
 assert.equal(createPulseControlPresets(formerStandard).index,0);
 presets.index=1;
 presets.slots[1]=pulsePresetControls({...INITIAL_PULSE_RULES,emissionCooldown:27,limitEmissions:true,fibonacciImpact:true,
  sourceMode:'prime',primePrime:9,emissionLimit:123});
 assert.equal(Object.keys(presets.slots[1]).length,8);
 assert.equal(presets.slots[1].fibonacciImpact,true);
 assert.throws(()=>validatePulseControlPresets({...presets,index:4}));
 assert.throws(()=>validatePulseControlPresets({...presets,slots:[presets.slots[0]]}));
 assert.throws(()=>validatePulseControlPresets({...presets,slots:presets.slots.map(slot=>({...slot,emissionLimit:123}))}));
 presets.slots[0].collisionNeighborMode='farthest';
 presets.slots[2].emissionLimit=71;
 settings.pulseControlPresets=presets;
 assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).pulseControlPresets,presets);
});

test('distinct waves immediately advance the collision rank once, without a flash or pending transition',()=>{
 for(const rank of [3,11]) {
  const {n,board,state}=collisionFixture(false,rank);
  let result=runPulseSparksGeneration(n,board,palette,state,originalRules);
  assert.equal(board[12].k,(rank+1)%12);assert.deepEqual(result.state.sparks,[]);
  result=runPulseSparksGeneration(n,board,palette,result.state,originalRules);
  assert.equal(board[12].k,(rank+1)%12);
  assert(!result.state.sparks.some(s=>s.index===12));
 }
});

test('the lotus paints one seeded, winding, 11-cell palette trail from a single collision',()=>{
 const n=31, center=15*n+15;
 assert.equal(validatePulseRules({}).fibonacciImpact,false);
 assert.throws(()=>validatePulseRules({fibonacciImpact:1}));
 for(const length of [23,64,264]){
  const colors=Array.from({length},(_,rank)=>'#'+rank.toString(16).padStart(6,'0'));
  const board=Array.from({length:n*n},()=>({...tile(length-5),prevK:0}));
  const state=createPulseState(n,14237);
  state.front=[[center-1,1,4,1],[center+1,2,4,1]];
  state.emissionCooldowns=Array(n*n).fill(60);
  const rules={...DEFAULT_PULSE_RULES,sourceMode:'prime',primePrime:3,singlePointCollisions:true,fibonacciImpact:true,lotusTrailVersion:2};
  assert.throws(()=>validatePulseSnapshot({pulseVersion:1,rules,state:createPulseState(n)}),/seed/);
  const snapshot=validatePulseSnapshot(JSON.parse(JSON.stringify({pulseVersion:1,rules,state})));
  const result=runPulseSparksGeneration(n,structuredClone(board),colors,snapshot.state,snapshot.rules);
  assert.deepEqual(result,runPulseSparksGeneration(n,structuredClone(board),colors,state,rules),'seed and frame reproduce the trail');
  const fixed=runPulseSparksGeneration(n,structuredClone(board),colors,state,{...rules,fibonacciImpact:false});
  assert.deepEqual(result.state,fixed.state,'trail painting does not change incoming fronts or wave cooldowns');
  assert.equal(result.board[center].k,length-2,'the configured Impact supplies the first color');
  assert.equal(fixed.board.filter(cell=>cell.prevK===null).length,1);
  const painted=result.board.flatMap((cell,index)=>cell.prevK===null?[index]:[]);
  assert.equal(painted.length,11);
  const path=Array.from({length:11},(_,step)=>painted.find(index=>result.board[index].k===(length-2+step)%length));
  assert.equal(path[0],center);
  const directions=new Set();
  for(let step=1;step<path.length;step++){
   const dr=Math.floor(path[step]/n)-Math.floor(path[step-1]/n), dc=path[step]%n-path[step-1]%n;
   assert.equal(Math.max(Math.abs(dr),Math.abs(dc)),1,'consecutive colors occupy adjacent cells');
   directions.add(dr+':'+dc);
  }
  assert(directions.size>1,'the trail bends');
  const alternate=runPulseSparksGeneration(n,structuredClone(board),colors,{...state,emissionSeed:912},rules);
  assert.notDeepEqual(alternate.board,result.board,'another seed can choose a different trail');
 }
});

test('the lotus paints from multiple collision cells and stops at blocked cells',()=>{
 const n=21, center=10*n+10;
 const board=Array.from({length:n*n},()=>({...tile(0),prevK:1}));
 const state=createPulseState(n,123);
 state.front=[[center-1,1,4,2],[center+1,2,4,2]];
 state.emissionCooldowns=Array(n*n).fill(60);
 const rules={...DEFAULT_PULSE_RULES,fibonacciFibonacci:2};
 const fixed=runPulseSparksGeneration(n,structuredClone(board),palette,state,rules);
 const lotus=runPulseSparksGeneration(n,structuredClone(board),palette,state,{...rules,fibonacciImpact:true,lotusTrailVersion:2});
 const centers=fixed.board.flatMap((cell,index)=>cell.prevK===null?[index]:[]);
 assert.equal(centers.length,3);
 for(const index of centers)assert.equal(lotus.board[index].k,2,'trails reserve all collision colors');
 assert(lotus.board.filter(cell=>cell.prevK===null&&cell.k===3).length>=3,'multiple origins paint additional colors');
 const isolated=collisionFixture();
 isolated.state.emissionSeed=123;
 isolated.state.front=isolated.state.front.map(wave=>[...wave,2]);
 isolated.state.emissionCooldowns=Array(isolated.n*isolated.n).fill(60);
 const blocked=runPulseSparksGeneration(isolated.n,structuredClone(isolated.board),palette,isolated.state,{...rules,fibonacciImpact:true,lotusTrailVersion:2});
 assert(blocked.board.filter(cell=>cell.isGold).every(cell=>cell.k===0));
 assert.equal(blocked.board[12].k,5);
});

test('new Lotus runs sample about one in five collisions while every collision applies Impact',()=>{
 const {n,board,state}=collisionFixture(false,3);
 state.front=state.front.map(wave=>[...wave,2]);
 state.emissionCooldowns=Array(n*n).fill(60);
 const impact={...DEFAULT_PULSE_RULES,fibonacciFibonacci:2,singlePointCollisions:true};
 const lotus={...impact,fibonacciImpact:true};
 let trails=0;
 let sampledSeed;
 for(let seed=0;seed<1000;seed++){
  const runtime={...state,emissionSeed:seed,frame:1+seed%7};
  const result=runPulseSparksGeneration(n,structuredClone(board),palette,runtime,lotus);
  const plain=runPulseSparksGeneration(n,structuredClone(board),palette,runtime,impact);
  assert.equal(result.board[12].k,5);
  assert.deepEqual(result.state,plain.state);
  if (result.board[11].k!==plain.board[11].k || result.board[13].k!==plain.board[13].k) {
   trails++;
   sampledSeed=seed;
  }
 }
 assert(trails>=170&&trails<=230,'the seeded sample stays close to 20 percent');
 const runtime={...state,emissionSeed:sampledSeed,frame:1+sampledSeed%7};
 const snapshot=validatePulseSnapshot(JSON.parse(JSON.stringify({
  pulseVersion:1,rules:{...lotus,lotusTrailVersion:LOTUS_TRAIL_VERSION},state:runtime
 })));
 assert.deepEqual(
  runPulseSparksGeneration(n,structuredClone(board),palette,snapshot.state,snapshot.rules),
  runPulseSparksGeneration(n,structuredClone(board),palette,runtime,lotus)
 );
});

test('lotus trails modestly favor the next painted color over a neighboring palette rank',()=>{
 const {n,board,state}=collisionFixture(false,1);
 const colors=['#fafafa','#444444','#a00000','#151515','#ffffff','#00ff00'];
 board[7]=tile(0); // Near the next painted white, despite its distant rank.
 board[17]=tile(3); // Adjacent rank, but far from white.
 state.front=[[11,1,4,1],[13,2,4,1]];
 state.emissionCooldowns=Array(n*n).fill(60);
 const rules={...DEFAULT_PULSE_RULES,sourceMode:'prime',primePrime:2,
  singlePointCollisions:true,fibonacciImpact:true,lotusTrailVersion:2};
 const legacy=validatePulseSnapshot({pulseVersion:1,rules:{...rules,lotusTrailVersion:undefined},state:{...state,emissionSeed:0}});
 assert.equal(legacy.rules.lotusTrailVersion,1);
 assert.equal(validatePulsePreferences(legacy.rules).lotusTrailVersion,undefined);
 const count=(north,south)=>{
  const painted=[0,0];
  for(let seed=0;seed<512;seed++){
   const fixture=structuredClone(board);
   fixture[7]=tile(north);
   fixture[17]=tile(south);
   const result=runPulseSparksGeneration(n,fixture,colors,{...state,emissionSeed:seed},rules).board;
   painted[0]+=Number(result[7].k===4);
   painted[1]+=Number(result[17].k===4);
  }
  return painted;
 };
 const [northSimilar,southDissimilar]=count(0,3);
 const [northDissimilar,southSimilar]=count(3,0);
 assert(northSimilar>northDissimilar&&southSimilar>southDissimilar,'the color bonus works in either direction');
 assert(northDissimilar>0&&southDissimilar>0,'less similar neighbors can still be chosen');
});

test('single-point collisions color the center of a first meeting once per pair',()=>{
 const n=17, mid=8, sources=[mid*n+5,mid*n+11];
 const rules={...DEFAULT_PULSE_RULES,fibonacciFibonacci:1};
 assert.equal(validatePulseRules({}).singlePointCollisions,false);
 assert.throws(()=>validatePulseRules({singlePointCollisions:1}));
 assert(!Object.hasOwn(createPulseCycle({...rules,singlePointCollisions:true}).slots[0],'singlePointCollisions'));
 function launch(singlePointCollisions) {
  const board=Array.from({length:n*n},()=>tile(0));
  let state=createPulseState(n);
  state.front=sources.map(index=>[index,index,12,2]);
  state.emissionCooldowns=Array(n*n).fill(60);
  for(const index of sources) state.cooldown[index]=4;
  for(let i=0;i<3;i++) {
   ({state}=runPulseSparksGeneration(n,board,palette,state,{...rules,singlePointCollisions}));
  }
  return {board,state};
 }
 const legacy=launch(false), point=launch(true);
 const colored=board=>board.flatMap(({k},index)=>k?[index]:[]);
 assert.deepEqual(colored(legacy.board),Array.from({length:7},(_,i)=>(5+i)*n+mid));
 assert.deepEqual(colored(point.board),[mid*n+mid]);
 assert.deepEqual(point.state.front,legacy.state.front);
 assert.deepEqual(point.state.cooldown,legacy.state.cooldown);
 assert.deepEqual(point.state.collisionPairs,[sources]);
 const pointRules={...rules,singlePointCollisions:true};
 const snapshot=validatePulseSnapshot(JSON.parse(JSON.stringify({pulseVersion:1,rules:pointRules,state:point.state})));
 assert.deepEqual(snapshot.state,point.state);
 assert.throws(()=>restorePulseState({...point.state,collisionPairs:[[sources[0],sources[0]]]}));
 let state=snapshot.state;
 for(let i=0;i<9;i++){
  ({state}=runPulseSparksGeneration(n,point.board,palette,state,snapshot.rules));
 }
 assert.deepEqual(colored(point.board),[mid*n+mid],'the same pair does not cause another impact');
 assert.equal(state.collisionPairs,undefined,'expired waves release their pair');
});

test('color recovery moves one rank once after a wave and ignores gold cells',()=>{
 const n=5, colors=Array.from({length:264},(_,rank)=>String(rank));
 const createFixture=()=>{
  const board=Array.from({length:n*n},()=>tile(50,true)), state=createPulseState(n);
  for(const [index,rank] of [[12,25],[7,6],[11,8],[13,10],[17,49]])board[index]=tile(rank);
  board[12].prevK=20;
  state.cooldown[12]=2;
  return {board,state};
 };
 const rules={...DEFAULT_PULSE_RULES,sourceMode:'fibonacci',offsetMode:'off',colorRecovery:true};
 for(const mode of ['enabled','disabled','gold neighbor','distant neighbor']){
  const {board,state}=createFixture();
  if(mode==='gold neighbor')board[11].isGold=true;
  if(mode==='distant neighbor')board[13]=tile(11);
  const options={...rules,colorRecovery:mode!=='disabled'};
  const before=runPulseSparksGeneration(n,board,colors,state,options).state;
  assert.equal(board[12].k,25);
  const after=runPulseSparksGeneration(n,board,colors,restorePulseState(before),options).state;
  assert.equal(board[12].k,mode==='enabled'?24:25);
  assert.equal(board[12].v,board[12].k);
  runPulseSparksGeneration(n,board,colors,after,options);
  assert.equal(board[12].k,mode==='enabled'?24:25);
  assert.equal(board[24].k,50);
 }
 assert.equal(INITIAL_PULSE_RULES.colorRecovery,true);
 assert.equal(validatePulsePreferences({}).colorRecovery,false);
 assert.equal(validatePulsePreferences({colorRecovery:false}).colorRecovery,false);
 assert.equal(validatePulseRules({}).colorRecovery,false);
 assert.throws(()=>validatePulseRules({colorRecovery:1}));
 assert(!Object.hasOwn(createPulseCycle(rules).slots[0],'colorRecovery'));
 const snapshot=validatePulseSnapshot({pulseVersion:1,rules,state:createPulseState(n)});
 assert.equal(snapshot.rules.colorRecovery,true);
 const settings=defaultWorkspaceSettings();
 settings.rules.pulseSparks=rules;
 assert.equal(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).rules.pulseSparks.colorRecovery,true);
});

test('collision spread moves only immediate neighbors by one sorted rank',()=>{
 const n=7, colors=Array.from({length:64},(_,i)=>'#'+i.toString(16).padStart(6,'0'));
 const board=Array.from({length:n*n},()=>tile(50,true));
 const state=createPulseState(n);
 state.frame=1;
 state.front=[[23,1,5,1],[25,2,5,1]];
 for(const [i,k] of [[23,6],[24,7],[25,49],[16,8],[17,0],[18,12],[15,6]]) {
  board[i]=tile(k);
  if (i!==24) state.cooldown[i]=4;
 }
 const fixed=structuredClone(board);
 const rules={...DEFAULT_PULSE_RULES,primePrime:1,offsetMode:'off'};
 runPulseSparksGeneration(n,fixed,colors,state,rules);
 assert.deepEqual([fixed[23].k,fixed[24].k,fixed[25].k],[6,8,49]);
 const enabled={...rules,collisionSpread:true};
 runPulseSparksGeneration(n,board,colors,state,enabled);
 for(const [i,k] of [[23,7],[24,8],[25,48],[16,8],[17,1],[18,11],[15,6],[30,50]]) {
  assert.deepEqual(board[i],tile(k, i===30));
 }
 assert.equal(INITIAL_PULSE_RULES.collisionSpread,true);
 assert.equal(validatePulsePreferences({}).collisionSpread,false);
 assert.equal(validatePulsePreferences({collisionSpread:false}).collisionSpread,false);
 assert.throws(()=>validatePulseRules({collisionSpread:1}));
 const settings=defaultWorkspaceSettings();
 settings.rules.pulseSparks=enabled;
 assert.equal(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).rules.pulseSparks.collisionSpread,true);
 assert.equal(validateProfileSnapshot({settings}).settings.rules.pulseSparks.collisionSpread,true);
 assert(!Object.hasOwn(createPulseCycle(enabled).slots[0],'collisionSpread'));
 const snapshot=validatePulseSnapshot(JSON.parse(JSON.stringify({pulseVersion:1,rules:enabled,state})));
 assert.equal(snapshot.rules.collisionSpread,true);
 assert.equal(validatePulseSnapshot({pulseVersion:1,rules:{primePrime:1},state}).rules.collisionSpread,false);
});

test('collision neighbor modes use the four sides, four diagonals or one seeded pick',()=>{
 const n=7, colors=Array.from({length:64},(_,i)=>'#'+i.toString(16).padStart(6,'0'));
 const neighbors=[17,31,23,25,16,18,30,32];
 const compare=(mode,{seed=0,eligible=neighbors,active=true}={})=>{
  const board=Array.from({length:n*n},()=>tile(30,true));
  const state=createPulseState(n,seed);
  state.frame=1;
  state.front=[[23,1,5,1],[25,2,5,1]];
  board[23]=tile(30);
  board[25]=tile(30);
  board[24]=tile(8);
  for(const index of neighbors){
   if(eligible.includes(index)) board[index]=tile(index===17?0:6);
   else if(index===23||index===25) board[index]=tile(9);
   state.cooldown[index]=4;
  }
  const before=board.map(tile=>tile.k);
  const rules={...DEFAULT_PULSE_RULES,primePrime:1,collisionSpread:active,collisionNeighborMode:mode};
  const snapshot=validatePulseSnapshot(JSON.parse(JSON.stringify({pulseVersion:1,rules,state})));
  const copy=structuredClone(board);
  assert.deepEqual(runPulseSparksGeneration(n,board,colors,state,rules),
   runPulseSparksGeneration(n,copy,colors,snapshot.state,snapshot.rules));
  assert.equal(board[24].k,9);
  return neighbors.filter(index=>board[index].k!==before[index]);
 };
 assert.deepEqual(compare('all'),neighbors);
 assert.deepEqual(compare('orthogonal'),neighbors.slice(0,4));
 assert.deepEqual(compare('diagonal'),neighbors.slice(4));
 assert.deepEqual(compare('farthest'),[17]);
 assert.deepEqual(compare('farthest',{active:false}),[]);
 const randomChoices=new Set();
 for(let seed=0;seed<48;seed++){
  const eligible=[16];
  const move=compare('random',{seed,eligible});
  assert(move.length===0||move[0]===16);
  randomChoices.add(move.length);
  assert.deepEqual(compare('random-eligible',{seed,eligible}),eligible);
 }
 assert.deepEqual([...randomChoices].sort(),[0,1]);
 const rules={...DEFAULT_PULSE_RULES,collisionSpread:true,collisionNeighborMode:'random-eligible'};
 assert.throws(()=>validatePulseSnapshot({pulseVersion:1,rules,state:createPulseState(n)}),/seed/);
 const recordedState={...createPulseState(n),emissionSeed:123};
 assert.equal(validatePulseSnapshot({pulseVersion:1,rules,state:recordedState}).rules.collisionNeighborMode,'random-eligible');
 assert.throws(()=>validatePulseRules({collisionNeighborMode:'invalid'}));
 assert.equal(INITIAL_PULSE_RULES.collisionNeighborMode,'all');
 assert.equal(validatePulsePreferences({}).collisionNeighborMode,'all');
 assert.equal(validatePulsePreferences({collisionNeighborMode:'farthest'}).collisionNeighborMode,'farthest');
 assert.equal(validatePulseRules({}).collisionNeighborMode,'all');
 assert(!Object.hasOwn(createPulseCycle(rules).slots[0],'collisionNeighborMode'));
 const settings=defaultWorkspaceSettings();
 settings.rules.pulseSparks=rules;
 assert.equal(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).rules.pulseSparks.collisionNeighborMode,'all');
});

test('overlapping collision pulls cancel or move once, and collision centers keep their own outcomes',()=>{
 const n=7;
 for(const [secondRank,neighborRank] of [[8,5],[2,4]]) {
  const board=Array.from({length:n*n},()=>tile(0,true));
  const state=createPulseState(n);
  state.frame=1;
  state.front=[[10,1,5,1],[24,2,5,1],[38,3,5,1]];
  for(const [i,k] of [[10,5],[17,2],[24,5],[25,5],[31,secondRank],[38,5]]) {
   board[i]=tile(k);
   if (i!==17 && i!==31) state.cooldown[i]=4;
  }
  runPulseSparksGeneration(n,board,palette,state,{...DEFAULT_PULSE_RULES,primePrime:1,collisionSpread:true});
  assert.deepEqual([board[17].k,board[25].k,board[31].k],[3,neighborRank,secondRank+1]);
 }

 const n2=5, board=Array.from({length:n2*n2},()=>tile(0,true)),state=createPulseState(n2);
 state.frame=1;
 state.front=[[6,1,5,1],[8,2,5,1]];
 for(const [i,k] of [[6,1],[7,2],[8,1],[12,4]]) board[i]=tile(k);
 runPulseSparksGeneration(n2,board,palette,state,{...DEFAULT_PULSE_RULES,primePrime:1,collisionSpread:true});
 assert.deepEqual([board[7].k,board[12].k],[3,5]);
});

test('branches of the same emission merge without a false spark and a lone front reaches eight neighbors',()=>{
 const {n,board,state}=collisionFixture(true);
 const result=runPulseSparksGeneration(n,board,palette,state,originalRules);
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
 state=runPulseSparksGeneration(3,board,palette,state,originalRules).state;assert.equal(state.offset,1);
 board.forEach(t=>t.k=2);state=runPulseSparksGeneration(3,board,palette,state,originalRules).state;assert.equal(state.offset,1);
 state.offset=11;state=runPulseSparksGeneration(3,board,palette,state,originalRules).state;assert.equal(state.offset,0);
 const gold=Array.from({length:9},()=>tile(3,true));state.offset=7;
 state=runPulseSparksGeneration(3,gold,palette,state,originalRules).state;assert.equal(state.offset,7);
});

test('collision advancement follows every live sort and does not overwrite later brush/gold edits',()=>{
 for(const {method} of SORT_MODES) {
  const {n,board,state}=collisionFixture();
  const sorted=sortColorsArray(palette,method);
  for(const t of board)t.k=sorted.indexOf(palette[t.k]);
  const rank=sorted.indexOf(palette[3]);
  const next=runPulseSparksGeneration(n,board,sorted,state,originalRules).state;
  assert.equal(board[12].k,(rank+1)%12,method);
  assert.deepEqual(next.sparks,[]);
 }
 for(const gold of [false,true]) {
  const {n,board,state}=collisionFixture();const next=runPulseSparksGeneration(n,board,palette,state,originalRules).state;
  board[12].k=6;board[12].isGold=gold;
  runPulseSparksGeneration(n,board,palette,next,originalRules);assert.equal(board[12].k,6);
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
  const result=runPulseSparksGeneration(9,uniform,palette,runtime,originalRules);runtime=result.state;
  restorePulseState(runtime);changes+=uniform.filter((tile,index)=>tile.k!==before[index]).length;emissions+=runtime.front.length;
  assert.deepEqual(runtime.sparks,[]);
  if(frame===0)assert(runtime.front.length>0&&runtime.front.length<81,'distributed startup');
 }
 assert(changes>0&&emissions>0,'uniform input still evolves without flashes');
 assert.equal(PULSE_INTERVAL,8);
});

test('standalone rules serialize through settings and profiles without runtime',()=>{
 const settings=defaultWorkspaceSettings();settings.rules.pulseSparks=validatePulseRules({...PULSE_PRESETS.interactions,offsetMode:'return'});
 const decoded=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings));
 assert.deepEqual(decoded.rules.pulseSparks,settings.rules.pulseSparks);
 assert.deepEqual(validateProfileSnapshot({settings}).settings.rules.pulseSparks,settings.rules.pulseSparks);
});

test('legacy profiles keep supported preferences and old recipes keep the recorded interval',()=>{
 const settings=defaultWorkspaceSettings();
 settings.rules.pulseSparks={...PULSE_PRESETS.undertow,emissionInterval:13};
 const inherited=validateProfileSnapshot({settings}).settings.rules.pulseSparks;
 assert.deepEqual(inherited,validatePulseRules({...settings.rules.pulseSparks,emissionInterval:8,emissionCooldown:60,collisionNeighborMode:'all',singlePointCollisions:true,emissionLimit:null}));
 const oldSnapshot=validatePulseSnapshot({pulseVersion:1,rules:settings.rules.pulseSparks,state:createPulseState(9)});
 assert.equal(oldSnapshot.rules.emissionInterval,13);
 assert.equal(oldSnapshot.rules.emissionJitter,false,'an older recording uses its original fixed timing');
 assert.equal(oldSnapshot.rules.emissionCooldown,4,'older recordings keep the original cooldown');
 assert.equal(oldSnapshot.rules.collisionNeighborMode,'all','older recordings keep their original neighbor mode');
 assert.equal(oldSnapshot.state.emissionSeed,undefined);

 for (const emissionJitter of [true,false]) {
  settings.rules.pulseSparks={...DEFAULT_PULSE_RULES,emissionJitter};
  settings.cycles.pulseSparks=createPulseCycle(settings.rules.pulseSparks);
  assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).rules.pulseSparks,settings.rules.pulseSparks);
  assert.deepEqual(validateProfileSnapshot({settings}).settings.rules.pulseSparks,settings.rules.pulseSparks);
 }
});

test('seeded emission timing shifts roughly ten percent of opportunities by one generation',()=>{
 const n=12, count=n*n, interval=8;
 const board=Array.from({length:count},()=>tile(0));
 const record=(enabled,seed,rate=interval)=>{
  const frames=Array.from({length:count},()=>[]);
  for(let frame=0;frame<81;frame++){
   const state=createPulseState(n,seed);state.frame=frame;
   const {state:next}=runPulseSparksGeneration(n,board,palette,state,{...DEFAULT_PULSE_RULES,emissionInterval:rate,emissionJitter:enabled});
   for(const [index] of next.front)frames[index].push(frame);
  }
  return frames;
 };
 const fixed=record(false,31),jittered=record(true,31);
 assert.deepEqual(record(true,31),jittered);
 assert.notDeepEqual(record(true,32),jittered);
 const shifts=[];
 for(const [index,nominal] of fixed.entries())for(const frame of nominal.filter(frame=>frame>0&&frame<80)){
  const matches=jittered[index].filter(at=>Math.abs(at-frame)<=1);
  assert.equal(matches.length,1,'each nominal opportunity stays unique');
  shifts.push(matches[0]-frame);
 }
 for(const direction of [-1,1]){
  const ratio=shifts.filter(shift=>shift===direction).length/shifts.length;
  assert(ratio>.035&&ratio<.065,`roughly five percent shift by ${direction}`);
 }
 for(const rate of [1,2])assert.deepEqual(record(true,31,rate),record(false,31,rate));
});

test('jitter is a shared preference and a recorded seed resumes exact artwork',()=>{
 const rules={...INITIAL_PULSE_RULES,emissionJitter:true};
 const n=9, board=Array.from({length:n*n},()=>tile(0));
 let state=createPulseState(n,0);
 for(let i=0;i<17;i++)state=runPulseSparksGeneration(n,board,palette,state,rules).state;
 const snapshot=validatePulseSnapshot(JSON.parse(JSON.stringify({pulseVersion:1,rules,state})));
 const copy=structuredClone(board);
 let restored=snapshot.state;
 assert.equal(restored.emissionSeed,0);
 for(let i=0;i<30;i++){
  state=runPulseSparksGeneration(n,board,palette,state,rules).state;
  restored=runPulseSparksGeneration(n,copy,palette,restored,snapshot.rules).state;
  assert.deepEqual(copy,board);
  assert.deepEqual(restored,state);
 }
 const settings=defaultWorkspaceSettings();
 settings.rules.pulseSparks=rules;
 const decoded=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings));
 assert.equal(decoded.rules.pulseSparks.emissionJitter,true);
 assert(!Object.hasOwn(decoded.rules.pulseSparks,'emissionSeed'));
 assert(!Object.hasOwn(createPulseCycle(rules).slots[0],'emissionJitter'));
 assert.throws(()=>validatePulseSnapshot({pulseVersion:1,rules,state:createPulseState(n)}));
 assert.throws(()=>restorePulseState({...state,emissionSeed:0x100000000}));
 assert.throws(()=>validatePulseRules({emissionJitter:1}));
});

test('retired triangular sources migrate without losing supported rules or waves',()=>{
 for(const [sourceMode,expected] of [['triangular','both'],['prime-triangular','prime'],
  ['fibonacci-triangular','fibonacci'],['prime-fibonacci-triangular','both']]) {
  const rules={...INITIAL_PULSE_RULES,sourceMode,triangularTriangular:-7,primeFibonacci:9};
  const validated=validatePulseRules(rules);
  assert.equal(validated.sourceMode,expected);
  assert.equal(validated.primeFibonacci,9);
  assert(!Object.hasOwn(validated,'triangularTriangular'));
 }
 const rules={...INITIAL_PULSE_RULES,sourceMode:'fibonacci-triangular',triangularTriangular:-7};
 const settings=defaultWorkspaceSettings();
 settings.rules.pulseSparks=rules;
 settings.cycles.pulseSparks=createPulseCycle();
 settings.cycles.pulseSparks.slots[0]={sourceMode:rules.sourceMode,triangularTriangular:-7,primePrime:4};
 const restored=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings));
 assert.equal(restored.rules.pulseSparks.sourceMode,'fibonacci');
 assert.equal(restored.cycles.pulseSparks.slots[0].primePrime,4);
 assert(!Object.hasOwn(restored.cycles.pulseSparks.slots[0],'triangularTriangular'));
 const state=createPulseState(3,1);
 state.front=[[0,1,5,8],[1,2,5,10],[2,3,5,11]];
 state.collisionPairs=[[1,2],[2,3]];
 const snapshot=validatePulseSnapshot({pulseVersion:1,rules,state});
 assert.deepEqual(snapshot.state.front,[[1,2,5,2],[2,3,5,3]]);
 assert.deepEqual(snapshot.state.collisionPairs,[[2,3]]);
 assert.throws(()=>pulseTypes(264,'triangular'));
});

test('source memberships and fixed priority implement all collision pairs',()=>{
 const types=pulseTypes(24);assert.equal(types[1],2);assert.equal(types[2],3);assert.equal(types[3],3);assert.equal(types[4],0);assert.equal(types[8],2);assert.equal(types[7],1);assert.equal(types[13],3);
 for(let a=1;a<=3;a++)for(let b=1;b<=3;b++){
  assert.equal(pulseCollisionAdvance(a,b,PULSE_PRESETS.classic),a===3||b===3||a!==b?0:a===1?2:-2);
  assert.equal(pulseCollisionAdvance(a,b,PULSE_PRESETS.interactions),a===3||b===3||a!==b?3:a===1?1:2);
  assert.equal(pulseCollisionAdvance(a,b,ACTIVE_PULSE_PRESETS.interactions),a===3||b===3||a!==b?3:a===1?1:-2);
 }
 assert.deepEqual(validatePulseRules(),DEFAULT_PULSE_RULES);
 for(const rules of [{mixed:265},{offsetMode:'reset'},{other:1}])assert.throws(()=>validatePulseRules(rules));
});

test('typed waves apply the configured jump once, including wrap and mixed sources',()=>{
 for(const [a,b,step] of [[1,1,1],[2,2,-2],[1,2,3],[3,1,3],[2,3,3],[3,3,3]]) {
  const {n,board,state}=collisionFixture(false,10);state.front[0].push(a);state.front[1].push(b);
  const result=runPulseSparksGeneration(n,board,palette,state,ACTIVE_PULSE_PRESETS.interactions);
  assert.equal(board[12].k,(10+step)%12);assert.deepEqual(result.state.sparks,[]);
  assert(result.state.front.every(wave=>wave.length===4));
 }
});

test('offset modes disable shifting or return only when unshifted sources exist',()=>{
 const board=Array.from({length:9},()=>tile(3)),state=createPulseState(3);state.frame=1;state.offset=1;
 const off=runPulseSparksGeneration(3,board,palette,state,{...DEFAULT_PULSE_RULES,offsetMode:'off'}).state;
 assert.equal(off.offset,0);assert.equal(off.front.length,0);
 const shifted=runPulseSparksGeneration(3,board,palette,state,{...DEFAULT_PULSE_RULES,offsetMode:'return'}).state;assert.equal(shifted.offset,1);
 board[0].k=0;const reset=runPulseSparksGeneration(3,board,palette,shifted,{...DEFAULT_PULSE_RULES,offsetMode:'return'}).state;assert.equal(reset.offset,0);
});

test('visibility is purely presentational and emission types survive live source-color changes',()=>{
 const board=Array.from({length:25},(_,i)=>tile(i%12)),copy=structuredClone(board),state=createPulseState(5);
 const a=runPulseSparksGeneration(5,board,palette,state,{...PULSE_PRESETS.interactions,showPulses:false});
 const b=runPulseSparksGeneration(5,copy,palette,createPulseState(5),{...PULSE_PRESETS.interactions,showPulses:true});
 assert.deepEqual(a,b);
 const fixture=collisionFixture(true);fixture.state.front=fixture.state.front.map(w=>[...w,2]);
 fixture.board[11].k=6;fixture.board[13].k=6;
 const next=runPulseSparksGeneration(5,fixture.board,palette,fixture.state,PULSE_PRESETS.interactions);
 assert(next.state.front.every(w=>w[3]===2),'in-flight type is not reclassified by current source pigment');
});

test('several arriving waves apply fixed priority once regardless of numeric values',()=>{
 const {n,board,state}=collisionFixture(false,10);board[7]=tile(10);state.cooldown[7]=4;
 state.front=[[11,51,5,1],[13,72,5,2],[7,93,5,3]];
 runPulseSparksGeneration(n,board,palette,state,PULSE_PRESETS.interactions);assert.equal(board[12].k,1);
 const another=collisionFixture(false,10);another.board[7]=tile(10);another.state.cooldown[7]=4;
 another.state.front=[[11,51,5,1],[13,72,5,1],[7,93,5,2]];
 runPulseSparksGeneration(n,another.board,palette,another.state,{...PULSE_PRESETS.interactions,primePrime:7});assert.equal(another.board[12].k,1);
});

test('historical rules preserve the previous pulse engine artwork exactly, including live palette remaps',async()=>{
 const {runPulseSparksGeneration:before}=await import('./fixtures/pulse-sparks-classic-before.mjs');
 for(const n of [1,2,31,100]) {
  const board=Array.from({length:n*n},(_,i)=>tile((i*7+3)%12,i%523===0)),reference=structuredClone(board);
  let current,prior;
  for(let frame=0;frame<48;frame++) {
   if(frame===12)for(let i=0;i<board.length;i++)board[i].k=reference[i].k=11-board[i].k;
   current=runPulseSparksGeneration(n,board,palette,current,originalRules).state;
   prior=before(n,reference,palette,prior).state;
   assert.deepEqual(board,reference,'same pigments, ranks and gold at '+n+'/'+frame);
   assert.equal(current.offset,prior.offset);
  }
 }
});


test('signed collision steps wrap backward immediately for every collision class',()=>{
 for(const [a,b,key,step,rank] of [[1,1,'primePrime',-1,0],[2,2,'fibonacciFibonacci',-2,1],[1,2,'primeFibonacci',-3,0],[3,1,'primeFibonacci',-4,2],[3,3,'primeFibonacci',-132,3],[1,1,'primePrime',0,3]]) {
  const {n,board,state}=collisionFixture(false,rank);state.front[0].push(a);state.front[1].push(b);
  runPulseSparksGeneration(n,board,palette,state,{...PULSE_PRESETS.interactions,[key]:step});
  assert.equal(board[12].k,((rank+step)%12+12)%12);assert.equal(board[12].v,board[12].k);
 }
 const {n,board,state}=collisionFixture(false,10);board[7]=tile(10);state.cooldown[7]=4;state.front=[[11,51,5,1],[13,72,5,1],[7,93,5,2]];
 runPulseSparksGeneration(n,board,palette,state,{...PULSE_PRESETS.interactions,primePrime:-7,primeFibonacci:-3});
 assert.equal(board[12].k,7,'higher-priority cross-family rule wins, including negative values');
 for (const key of ['primePrime','fibonacciFibonacci','primeFibonacci']) {
  for (const step of [-132,132]) assert.equal(validatePulseRules({[key]:step})[key],step);
  for (const step of [-133,133]) assert.throws(()=>validatePulseRules({[key]:step}));
 }
 assert.throws(()=>validatePulseRules({...DEFAULT_PULSE_RULES,mixed:-265}));
});

test('source selection filters emitters and shared ordinals become the active class',()=>{
 const prime=pulseTypes(24,'prime'),fibonacci=pulseTypes(24,'fibonacci');
 for(const rank of [2,3,5,13]){assert.equal(prime[rank],1);assert.equal(fibonacci[rank],2);}
 assert.equal(prime[1],0);assert.equal(prime[7],1);assert.equal(prime[8],0);
 assert.equal(fibonacci[1],2);assert.equal(fibonacci[7],0);assert.equal(fibonacci[8],2);
 for(const [sourceMode,type] of [['prime',1],['fibonacci',2]]) {
  const board=Array.from({length:81},(_,i)=>tile(i%12));
  const next=runPulseSparksGeneration(9,board,palette,undefined,{...DEFAULT_PULSE_RULES,sourceMode}).state;
  assert(next.front.length>0);assert(next.front.every(wave=>wave[3]===type));
 }
 assert.equal(validatePulseRules({}).sourceMode,'both','old settings retain both source families');
 assert.throws(()=>validatePulseRules({sourceMode:'neither'}));
});

test('offset searches and return-to-base honor the enabled source family',()=>{
 const board=Array.from({length:9},()=>tile(0)),state=createPulseState(3);state.frame=1;
 const off=runPulseSparksGeneration(3,board,palette,state,{...DEFAULT_PULSE_RULES,sourceMode:'prime',offsetMode:'off'}).state;
 assert.equal(off.front.length,0);assert.equal(off.offset,0);
 const shifted=runPulseSparksGeneration(3,board,palette,state,{...DEFAULT_PULSE_RULES,sourceMode:'prime',offsetMode:'accumulate'}).state;assert.equal(shifted.offset,2);
 const retained=runPulseSparksGeneration(3,board,palette,shifted,{...DEFAULT_PULSE_RULES,sourceMode:'prime',offsetMode:'return'}).state;assert.equal(retained.offset,2,'Fibonacci-only original sources do not reset a Prime-only offset');
 board[0].k=1;const reset=runPulseSparksGeneration(3,board,palette,retained,{...DEFAULT_PULSE_RULES,sourceMode:'prime',offsetMode:'return'}).state;assert.equal(reset.offset,0);
});

test('negative steps and single-family choices persist in settings, profiles and recorded snapshots',()=>{
 const rules=validatePulseRules({...PULSE_PRESETS.interactions,primePrime:-1,fibonacciFibonacci:-2,primeFibonacci:-3,sourceMode:'prime'});
 const settings=defaultWorkspaceSettings();settings.rules.pulseSparks=rules;
 assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).rules.pulseSparks,rules);
 assert.deepEqual(validateProfileSnapshot({settings}).settings.rules.pulseSparks,rules);
 const board=Array.from({length:81},(_,i)=>tile(i%12)),state=runPulseSparksGeneration(9,board,palette,undefined,rules).state;
 const snapshot=validatePulseSnapshot(JSON.parse(JSON.stringify({pulseVersion:1,rules,state})));assert.deepEqual(snapshot.rules,rules);
 const copy=structuredClone(board),a=runPulseSparksGeneration(9,board,palette,state,rules),b=runPulseSparksGeneration(9,copy,palette,snapshot.state,snapshot.rules);assert.deepEqual(a,b);
});


test('priority is symmetric and independent of configured step magnitude and sign',()=>{
 for(const [primePrime,fibonacciFibonacci,primeFibonacci] of [[132,131,-132],[-132,132,0],[0,-1,-2]]){
  const rules={...DEFAULT_PULSE_RULES,primePrime,fibonacciFibonacci,primeFibonacci};
  for(const [a,b,key] of [[1,1,'primePrime'],[2,2,'fibonacciFibonacci'],[1,2,'primeFibonacci'],[3,1,'primeFibonacci'],[3,2,'primeFibonacci'],[3,3,'primeFibonacci']]){
   assert.equal(pulseCollisionAdvance(a,b,rules),rules[key]);assert.equal(pulseCollisionAdvance(b,a,rules),rules[key]);
  }
  const {n,board,state}=collisionFixture(false,10);board[7]=tile(10);state.cooldown[7]=4;
  state.front=[[11,51,5,1],[13,72,5,1],[7,93,5,2]];
  runPulseSparksGeneration(n,board,palette,state,rules);
  assert.equal(board[12].k,((10+primeFibonacci)%12+12)%12);
 }
});

test('old four-rule snapshots keep their original collisions and exact continuation',()=>{
 const old={primePrime:7,fibonacciFibonacci:2,primeFibonacci:-3,mixed:4,sourceMode:'both',offsetMode:'accumulate',showPulses:false};
 const rules=validatePulseRules(old);assert.equal(rules.collisionPolicy,'legacy');
 for(const [a,b,step] of [[1,1,7],[2,2,2],[1,2,-3],[3,1,4],[3,3,4]]){
  const {n,board,state}=collisionFixture(false,10);state.front[0].push(a);state.front[1].push(b);
  const snapshot=validatePulseSnapshot(JSON.parse(JSON.stringify({pulseVersion:1,rules:old,state})));
  const copy=structuredClone(board),actual=runPulseSparksGeneration(n,board,palette,state,rules),restored=runPulseSparksGeneration(n,copy,palette,snapshot.state,snapshot.rules);
  assert.deepEqual(actual,restored);assert.equal(board[12].k,((10+step)%12+12)%12);
 }
 const fixture=collisionFixture(false,10);fixture.board[7]=tile(10);fixture.state.cooldown[7]=4;fixture.state.front=[[11,51,5,1],[13,72,5,1],[7,93,5,2]];
 runPulseSparksGeneration(fixture.n,fixture.board,palette,fixture.state,rules);assert.equal(fixture.board[12].k,5,'legacy numeric maximum');
});

test('every active preset persists and evolves with its declared memberships and priority rules',()=>{
 assert.deepEqual(PULSE_PRESETS.undertow,{primePrime:4,fibonacciFibonacci:-8,primeFibonacci:0,sourceMode:'both'});
 for(const [id,preset] of Object.entries(ACTIVE_PULSE_PRESETS)){
  assert.deepEqual(Object.keys(preset),['primePrime','fibonacciFibonacci','primeFibonacci','sourceMode'],id);
  const rules=validatePulseRules(preset);
  assert.equal(rules.emissionInterval,8);
  const settings=defaultWorkspaceSettings();settings.rules.pulseSparks=rules;
  settings.cycles.pulseSparks=createPulseCycle(rules);
  assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).rules.pulseSparks??DEFAULT_PULSE_RULES,rules);
  const board=Array.from({length:81},(_,i)=>tile(i%12));let state;let changes=0;
  for(let frame=0;frame<48;frame++){const before=board.map(t=>t.k);state=runPulseSparksGeneration(9,board,palette,state,rules).state;changes+=board.filter((t,i)=>t.k!==before[i]).length;assert(state.front.every(w=>rules.sourceMode==='both'||w[3]===({prime:1,fibonacci:2,square:4})[rules.sourceMode]));}
  assert(changes>0,id+' changes pigments');
 }
});


test('United applies cross-family color changes with accumulated offset',()=>{
 assert.deepEqual(validatePulseRules(PULSE_PRESETS.rendezvous),DEFAULT_PULSE_RULES);
 assert.equal(DEFAULT_PULSE_RULES.sourceMode,'both');assert.equal(DEFAULT_PULSE_RULES.primeFibonacci,3);assert.equal(DEFAULT_PULSE_RULES.fibonacciFibonacci,0);assert.equal(DEFAULT_PULSE_RULES.primePrime,0);assert.equal(DEFAULT_PULSE_RULES.offsetMode,'accumulate');assert.equal(DEFAULT_PULSE_RULES.emissionInterval,8);
 for(const [a,b,step] of [[1,1,0],[2,2,0],[1,2,3],[3,3,3]]){
  const {n,board,state}=collisionFixture(false,1);state.front[0].push(a);state.front[1].push(b);
  runPulseSparksGeneration(n,board,palette,state);assert.equal(board[12].k,((1+step)%12+12)%12);
 }
 assert.equal(validatePulseRules({mixed:1}).emissionInterval,8);assert.equal(validatePulseRules({}).emissionInterval,8);
 for(const emissionInterval of [0,-1,8.5,'24',null,Number.MAX_SAFE_INTEGER+1])assert.throws(()=>validatePulseRules({...DEFAULT_PULSE_RULES,emissionInterval}));
});

test('emission interval spaces a single source deterministically and reduces scheduled emissions',()=>{
 for(const emissionInterval of [8,16,24,32,64]){
  const board=Array.from({length:25},()=>tile(0,true));board[12]=tile(0);let state;const emissions=[];
  const rules={...DEFAULT_PULSE_RULES,emissionInterval};
  for(let frame=0;frame<192;frame++){
   state=runPulseSparksGeneration(5,board,palette,state,rules).state;
   for(const [index,origin] of state.front)if(origin===frame*25+index)emissions.push(frame);
  }
  assert.equal(emissions.length,192/emissionInterval);for(let i=1;i<emissions.length;i++)assert.equal(emissions[i]-emissions[i-1],emissionInterval);
 }
});

test('emission cooldown skips scheduled opportunities and preserves wave interactions',()=>{
 for(const [emissionCooldown,emissionInterval,gap] of [[4,1,4],[60,1,60],[4,8,8],[60,8,64]]){
  const board=[tile(0)];
  const frames=[];
  let state;
  for(let frame=0;frame<145;frame++){
   state=runPulseSparksGeneration(1,board,palette,state,{...DEFAULT_PULSE_RULES,emissionCooldown,emissionInterval}).state;
   if(state.front.length)frames.push(frame);
  }
  assert(frames.length>1);
  assert(frames.slice(1).every((frame,index)=>frame-frames[index]===gap));
  if(emissionCooldown===4)assert(!Object.hasOwn(state,'emissionCooldowns'));
 }
 const {n,board,state}=collisionFixture(false,1);
 state.emissionCooldowns=Array(n*n).fill(0);
 state.emissionCooldowns[12]=55;
 runPulseSparksGeneration(n,board,palette,state,{...DEFAULT_PULSE_RULES,emissionCooldown:60});
 assert.equal(board[12].k,4,'an extended emission cooldown does not stop incoming collisions');
});

test('extended cooldown checkpoints finish after a shorter duration is selected',()=>{
 const rules={...DEFAULT_PULSE_RULES,emissionCooldown:60,emissionInterval:1};
 const board=[tile(0)];
 const {state}=runPulseSparksGeneration(1,board,palette,undefined,rules);
 assert.deepEqual(state.emissionCooldowns,[60]);
 const snapshot=validatePulseSnapshot(JSON.parse(JSON.stringify({pulseVersion:1,rules,state})));
 const shorter={...rules,emissionCooldown:4};
 let current=state,restored=snapshot.state;
 for(let frame=1;frame<=60;frame++){
  current=runPulseSparksGeneration(1,board,palette,current,shorter).state;
  restored=runPulseSparksGeneration(1,structuredClone(board),palette,restored,shorter).state;
  assert.deepEqual(current,restored);
  assert.equal(current.front.length,frame===60?1:0);
 }
 assert(!Object.hasOwn(current,'emissionCooldowns'));
 const settings=defaultWorkspaceSettings();
 settings.rules.pulseSparks=rules;
 assert.equal(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).rules.pulseSparks.emissionCooldown,60);
 assert.equal(validateProfileSnapshot({settings}).settings.rules.pulseSparks.emissionCooldown,60);
 assert(!Object.hasOwn(createPulseCycle(rules).slots[0],'emissionCooldown'));
 assert.equal(validatePulseRules({}).emissionCooldown,4);
 assert.throws(()=>validatePulseRules({emissionCooldown:61}));
 assert.throws(()=>restorePulseState({...state,emissionCooldowns:[61]}));
});

test('profiles and TXT use eight generations while older snapshots continue exactly',()=>{
 const settings=defaultWorkspaceSettings(),rules=validatePulseRules({...PULSE_PRESETS.interactions,emissionInterval:24});settings.rules.pulseSparks=rules;
 assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).rules.pulseSparks,{...rules,emissionInterval:8});assert.deepEqual(validateProfileSnapshot({settings}).settings.rules.pulseSparks,{...rules,emissionInterval:8});
 const board=Array.from({length:81},(_,i)=>tile(i%12));let state;
 for(let f=0;f<8;f++)state=runPulseSparksGeneration(9,board,palette,state,PULSE_PRESETS.interactions).state;
 const before=structuredClone(state);const snapshot=validatePulseSnapshot(JSON.parse(JSON.stringify({pulseVersion:1,rules,state})));assert.deepEqual(snapshot.state,before);
 const copy=structuredClone(board);let restored=snapshot.state;
 for(let f=0;f<64;f++){state=runPulseSparksGeneration(9,board,palette,state,rules).state;restored=runPulseSparksGeneration(9,copy,palette,restored,snapshot.rules).state;assert.deepEqual(board,copy);assert.deepEqual(state,restored);}
});


test('custom Pulse cycle positions round-trip in profile and TXT settings',()=>{
 const cycle=createPulseCycle({...PULSE_PRESETS.crosscurrent,offsetMode:'off'});
 assert.deepEqual(cycle.slots[0],PULSE_PRESETS.crosscurrent);
 assert.equal(cycle.index,0,'a settings-only preset can seed the first position');
 const custom=createPulseCycle({...DEFAULT_PULSE_RULES,emissionInterval:24});
 assert.deepEqual(custom.slots[0],PULSE_PRESETS.rendezvous,'shared interval is excluded from the slot');
 assert.deepEqual(custom.slots[2],PULSE_PRESETS.primeOrbit);
 cycle.slots[1]={...PULSE_PRESETS.jasmineEcho,primeFibonacci:-7};
 cycle.sources[1]='custom-1';
 const settings=defaultWorkspaceSettings();
 settings.cycles.pulseSparks=cycle;
 assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).cycles.pulseSparks,cycle);
 assert.deepEqual(validateProfileSnapshot({settings}).settings.cycles.pulseSparks,cycle);
 assert.throws(()=>validatePulseCycle({...cycle,index:3}));
 assert.deepEqual(validatePulseCycle({...cycle,slots:cycle.slots.map(rules=>({...rules,offsetMode:'return',emissionInterval:16,showPulses:true}))}),cycle);
});

test('legacy per-cycle controls migrate from the selected slot and named presets retain their Impact',()=>{
 const defaults=createPulseCycle();
 const sources=['interactions','classic','fibonacciEcho','primeOrbit'];
 const controls=pulseSlotControls({...INITIAL_PULSE_RULES,emissionCooldown:28,emissionLimit:97,collisionNeighborMode:'farthest'});
 const old={version:8,index:3,sources,slots:sources.map(id=>({...PULSE_PRESETS[id],controls:pulseSlotControls(INITIAL_PULSE_RULES)}))};
 old.slots[3].controls=controls;
 old.presets={fibonacciEcho:{...PULSE_PRESETS.fibonacciEcho,fibonacciFibonacci:-7,controls}};
 const settings=defaultWorkspaceSettings();
 settings.cycles.pulseSparks=old;
 settings.rules.pulseSparks={...INITIAL_PULSE_RULES,emissionInterval:23};
 const restored=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings));
 assert.deepEqual(pulseSlotControls(restored.rules.pulseSparks),controls);
 assert.equal(restored.rules.pulseSparks.emissionInterval,8);
 assert.deepEqual(restored.cycles.pulseSparks,{...defaults,index:2,
  slots:[PULSE_PRESETS.interactions,...defaults.slots.slice(1)],
  presets:{fibonacciEcho:{...PULSE_PRESETS.fibonacciEcho,fibonacciFibonacci:-7}}});
 assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(restored)),restored);
 const presets={};
 rememberPulseNamedPreset(presets,'fibonacciEcho',{...old.presets.fibonacciEcho});
 assert.deepEqual(presets,restored.cycles.pulseSparks.presets);
 assert.throws(()=>validatePulseCycle({...defaults,presets:{invalid:defaults.slots[0]}}));
});

test('factory cycle and three-slot profile migration preserve custom assignments and shared preferences', () => {
 const factory=createPulseCycle();
 assert.deepEqual(factory.sources,['interactions','fibonacciEcho','primeOrbit']);
 assert.deepEqual(factory.sources,PULSE_PRESET_CYCLE);
 assert.deepEqual(validatePulsePreferences({...INITIAL_PULSE_RULES,...factory.slots[0]}),INITIAL_PULSE_RULES);
 assert.equal(INITIAL_PULSE_RULES.showPulses,false);
 const formerEven={...PULSE_PRESETS.rendezvous,primePrime:2,fibonacciFibonacci:-2,primeFibonacci:0};
 const old={
  slots:[PULSE_PRESETS.rendezvous,{...PULSE_PRESETS.jasmineEcho,primeFibonacci:-9},formerEven],
  sources:['rendezvous','custom-1','classic'], index:2
 };
 const settings=defaultWorkspaceSettings();
 settings.cycles.pulseSparks=old;
 settings.rules.pulseSparks=validatePulseRules({...formerEven,showPulses:true,emissionInterval:19});
 const migrated=validateProfileSnapshot({settings}).settings;
 assert.deepEqual(migrated.cycles.pulseSparks,{
  version:PULSE_CYCLE_VERSION,
  slots:[PULSE_PRESETS.interactions,PULSE_PRESETS.fibonacciEcho,old.slots[1]],
  sources:['interactions','fibonacciEcho','custom-2'],index:0
 });
 assert.deepEqual(migrated.rules.pulseSparks,
  validatePulseRules({...PULSE_PRESETS.interactions,showPulses:false,emissionInterval:8}));
});

test('previous four-slot profiles refresh the factory order and retain custom positions',()=>{
 const sources=['primeOrbit','fibonacciEcho','undertow','rendezvous'];
 const slots=sources.map(id=>({...PULSE_PRESETS[id]}));
 const settings=defaultWorkspaceSettings();
 settings.rules.pulseSparks={...PULSE_PRESETS.primeOrbit,emissionInterval:13};
 const withoutCycle=validateProfileSnapshot({settings}).settings;
 assert.deepEqual(withoutCycle.rules.pulseSparks,validatePulsePreferences({...PULSE_PRESETS.fibonacciEcho,emissionInterval:13}));
 sources[1]='custom-1';
 slots[1].primeFibonacci=-4;
 settings.cycles.pulseSparks={sources,slots,index:0};
 const migrated=validateProfileSnapshot({settings}).settings;
 const cycle=migrated.cycles.pulseSparks;
 assert.deepEqual(migrated.rules.pulseSparks,withoutCycle.rules.pulseSparks);
 assert.deepEqual(cycle.sources,['interactions','fibonacciEcho','custom-2']);
 assert.deepEqual(cycle.slots[2],slots[1]);
 assert.deepEqual(validatePulseCycle(cycle),cycle);

 cycle.slots[0]={...PULSE_PRESETS.primeOrbit,primePrime:2};
 cycle.sources[0]='primeOrbit';
 assert.deepEqual(validatePulseCycle(cycle),cycle,'current manual Prime-first assignment is not migrated');
});

test('version-three factory slots migrate to Fibonacci and Interactions and keep custom and recorded +1',()=>{
 const oldFibonacci={...PULSE_PRESETS.fibonacciEcho,fibonacciFibonacci:1};
 const oldUnited={...PULSE_PRESETS.rendezvous,primeFibonacci:1};
 const settings=defaultWorkspaceSettings();
 settings.rules.pulseSparks={...oldFibonacci,emissionCooldown:4};
 const preferences=validateProfileSnapshot({settings}).settings.rules.pulseSparks;
 assert.equal(preferences.fibonacciFibonacci,5);
 assert.equal(preferences.emissionCooldown,4);
 const cycle={
  version:3,index:0,
  slots:[oldFibonacci,{...oldFibonacci},oldUnited,PULSE_PRESETS.crosscurrent],
  sources:['fibonacciEcho','custom-1','rendezvous','crosscurrent']
 };
 settings.cycles.pulseSparks=cycle;
 const migrated=validateProfileSnapshot({settings}).settings;
 assert.equal(migrated.rules.pulseSparks.fibonacciFibonacci,5);
 assert.deepEqual(migrated.cycles.pulseSparks.slots[1],PULSE_PRESETS.fibonacciEcho);
 assert.deepEqual(migrated.cycles.pulseSparks.slots[2],oldFibonacci);
 assert.deepEqual(migrated.cycles.pulseSparks.slots[0],PULSE_PRESETS.interactions);
 assert.equal(migrated.cycles.pulseSparks.slots.length,3);
 const coreProfile=validateProfileSnapshot({settings:{
  ...settings,
  rules:{...settings.rules,pulseSparks:{...PULSE_PRESETS.crosscurrent,collisionSpread:true}},
  cycles:{...settings.cycles,pulseSparks:{...cycle,index:3}}
 }}).settings;
 assert.equal(coreProfile.cycles.pulseSparks.index,0);
 assert.equal(coreProfile.rules.pulseSparks.fibonacciFibonacci,2);
 assert.equal(coreProfile.rules.pulseSparks.collisionSpread,true);
 const customFourth={...cycle,slots:[...cycle.slots],sources:[...cycle.sources]};
 customFourth.slots[3]={...PULSE_PRESETS.crosscurrent,primeFibonacci:-5};
 customFourth.sources[3]='custom-3';
 assert.equal(validatePulseCycle(customFourth).slots.length,3);
 const currentFibonacci={...INITIAL_PULSE_RULES,...PULSE_PRESETS.fibonacciEcho};
 for(const [rules,expected] of [[currentFibonacci,6],[oldFibonacci,2]]){
  const {n,board,state}=collisionFixture(false,1);
  state.front.forEach(wave=>wave.push(2));
  if (rules === currentFibonacci) state.emissionSeed=14327;
  const recorded=validatePulseSnapshot({pulseVersion:1,rules,state});
  runPulseSparksGeneration(n,board,palette,recorded.state,recorded.rules);
  assert.equal(board[12].k,expected);
 }
});

test('the new named defaults upgrade untouched slots and keep custom slots and old recordings',()=>{
 const sources=['fibonacciEcho','primeOrbit','interactions','classic'];
 const prior={version:5,sources,slots:sources.map(id=>({...PULSE_PRESETS[id]})),index:3};
 prior.slots[0]={...PULSE_PRESETS.fibonacciEcho,fibonacciFibonacci:3};
 prior.slots[1]={...PULSE_PRESETS.primeOrbit,primePrime:2};
 prior.slots[3]={primePrime:2,fibonacciFibonacci:-2,primeFibonacci:0,sourceMode:'both'};
 prior.index=3;
 const settings=defaultWorkspaceSettings();
 settings.cycles.pulseSparks=prior;
 settings.rules.pulseSparks=prior.slots[3];
 const upgraded=validateProfileSnapshot({settings}).settings;
 assert.deepEqual(upgraded.cycles.pulseSparks.slots,[PULSE_PRESETS.interactions,...createPulseCycle().slots.slice(1)]);
 assert.equal(upgraded.rules.pulseSparks.sourceMode,'both');
 assert(!Object.hasOwn(upgraded.rules.pulseSparks,'squareImpact'));
 prior.slots[1].primePrime=7;
 prior.sources[1]='custom-1';
 assert.equal(validatePulseCycle(prior).slots[2].primePrime,7);
 const old=validatePulseSnapshot({pulseVersion:1,rules:prior.slots[3],state:createPulseState(9)});
 assert.equal(old.rules.sourceMode,'both');
 assert.equal(old.rules.fibonacciFibonacci,-2);
});

test('current United assignments keep edited Impact, Off and recorded +5',()=>{
 const oldUnited={...PULSE_PRESETS.rendezvous,primeFibonacci:5};
 const cycle=createPulseCycle();
 cycle.index=2;
 cycle.slots[2]=oldUnited;
 cycle.sources[2]='rendezvous';
 cycle.slots[0]={...oldUnited};
 cycle.sources[0]='custom-0';
 const settings=defaultWorkspaceSettings();
 settings.cycles.pulseSparks=cycle;
 settings.rules.pulseSparks={...oldUnited,collisionSpread:false};
 const migrated=validateProfileSnapshot({settings}).settings;
 assert.deepEqual(migrated.cycles.pulseSparks.slots[2],oldUnited);
 assert.deepEqual(migrated.cycles.pulseSparks.slots[0],oldUnited);
 assert.equal(migrated.rules.pulseSparks.primeFibonacci,5);
 assert.equal(migrated.rules.pulseSparks.collisionSpread,false);
 const {n,board,state}=collisionFixture(false,1);
 const recorded=validatePulseSnapshot({pulseVersion:1,rules:oldUnited,state,cycleIndex:0});
 assert.equal(pulseSnapshotCycleIndex(recorded),0);
 runPulseSparksGeneration(n,board,palette,recorded.state,recorded.rules);
 assert.equal(board[12].k,6);
});

test('version four adopts Interactions in unedited PF positions and retains custom and recorded United settings',()=>{
 const sources=['fibonacciEcho','primeOrbit','rendezvous','classic'];
 const old={version:4,sources,slots:sources.map(id=>({...PULSE_PRESETS[id]})),index:2};
 old.index=2;
 old.slots[2]=PULSE_PRESETS.rendezvous;
 old.sources[2]='rendezvous';
 const settings=defaultWorkspaceSettings();
 settings.cycles.pulseSparks=old;
 settings.rules.pulseSparks=validatePulseRules({...PULSE_PRESETS.rendezvous,emissionCooldown:27});
 const migrated=validateProfileSnapshot({settings}).settings;
 assert.equal(migrated.cycles.pulseSparks.sources[0],'interactions');
 assert.deepEqual(migrated.cycles.pulseSparks.slots[0],{sourceMode:'both',primePrime:1,fibonacciFibonacci:2,primeFibonacci:3});
 assert.equal(migrated.rules.pulseSparks.fibonacciFibonacci,2);
 assert.equal(migrated.rules.pulseSparks.emissionCooldown,27);
 old.sources[2]='custom-2';
 old.slots[2]={...PULSE_PRESETS.rendezvous,primeFibonacci:7};
 assert.deepEqual(validatePulseCycle(old).slots[0],old.slots[2]);
 const recorded=validatePulseSnapshot({pulseVersion:1,cycleVersion:4,cycleIndex:2,rules:PULSE_PRESETS.rendezvous,state:createPulseState(9)});
 assert.equal(pulseSnapshotCycleIndex(recorded),0);
 assert.equal(recorded.rules.fibonacciFibonacci,0);
});

test('old and new snapshots resolve cycle positions without changing their recorded rules', () => {
 const older=validatePulseSnapshot({pulseVersion:1,cycleIndex:0,rules:DEFAULT_PULSE_RULES,state:createPulseState(9)});
 assert.equal(pulseSnapshotCycleIndex(older),0);
 assert.deepEqual(older.rules,DEFAULT_PULSE_RULES);
 assert.throws(()=>validatePulseSnapshot({...older,cycleIndex:3}));
 const previous=validatePulseSnapshot({...older,cycleVersion:2,cycleIndex:3});
 assert.equal(pulseSnapshotCycleIndex(previous),0);
 assert.deepEqual(previous.rules,older.rules);
 const oldCore=validatePulseSnapshot({...older,cycleVersion:3,cycleIndex:3,rules:PULSE_PRESETS.crosscurrent});
 assert.equal(pulseSnapshotCycleIndex(oldCore),0);
 assert.equal(oldCore.rules.primeFibonacci,-2);
 const oldEven=validatePulseSnapshot({...older,cycleVersion:5,cycleIndex:3,rules:PULSE_PRESETS.classic});
 assert.equal(pulseSnapshotCycleIndex(oldEven),0);
 assert.equal(oldEven.rules.squareImpact,5);
 const newer=validatePulseSnapshot({...older,cycleVersion:PULSE_CYCLE_VERSION,cycleIndex:2});
 assert.equal(pulseSnapshotCycleIndex(newer),2);
 assert.equal(pulseSnapshotCycleIndex({...newer,cycleIndex:0}),0);
});

test('version six to nine recordings retain cycle identity and exact recorded behavior', () => {
 const rules={...INITIAL_PULSE_RULES,...PULSE_PRESETS.primeOrbit,emissionLimit:127,emissionJitter:false,collisionSpread:false,singlePointCollisions:true};
 for (const [cycleVersion,cycleIndex] of [[6,2],[7,3],[8,3],[9,1]]) {
  const recorded=validatePulseSnapshot({pulseVersion:1,cycleVersion,cycleIndex,rules,state:createPulseState(9)});
  assert.equal(pulseSnapshotCycleIndex(recorded),2);
  assert.deepEqual(recorded.rules,rules);
 }
});

test('four-slot profiles keep surviving assignments and strip squares from editable rules',()=>{
 const settings=defaultWorkspaceSettings();
 const sources=['interactions','custom-1','rendezvous','classic'];
 settings.cycles.pulseSparks={version:9,sources,index:1,slots:[
  PULSE_PRESETS.interactions,
  {...PULSE_PRESETS.primeOrbit,sourceMode:'prime-square',primePrime:17,squareImpact:-8},
  PULSE_PRESETS.rendezvous,PULSE_PRESETS.classic
 ],presets:{classic:PULSE_PRESETS.classic,rendezvous:PULSE_PRESETS.rendezvous,undertow:PULSE_PRESETS.undertow,
  counterpoint:PULSE_PRESETS.counterpoint,jasmineEcho:{...PULSE_PRESETS.jasmineEcho,sourceMode:'all',squareImpact:3}}};
 settings.rules.pulseSparks={...INITIAL_PULSE_RULES,...settings.cycles.pulseSparks.slots[1]};
 const restored=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings));
 const cycle=restored.cycles.pulseSparks;
 assert.deepEqual(Object.keys(ACTIVE_PULSE_PRESETS),['interactions','fibonacciEcho','primeOrbit','jasmineEcho','crosscurrent','counterpoint']);
 assert.deepEqual(cycle.sources,['interactions','custom-1','custom-2']);
 assert.equal(cycle.index,2);
 assert.deepEqual(cycle.slots[1],PULSE_PRESETS.rendezvous);
 assert.equal(cycle.slots[2].primePrime,17);
 assert.equal(cycle.slots[2].sourceMode,'prime');
 assert.equal(restored.rules.pulseSparks.sourceMode,'prime');
 assert(!Object.hasOwn(restored.rules.pulseSparks,'squareImpact'));
 assert.deepEqual(cycle.presets,{counterpoint:PULSE_PRESETS.counterpoint,jasmineEcho:PULSE_PRESETS.jasmineEcho});
 assert.deepEqual(validatePulseCycle(cycle),cycle);
 const recording=validatePulseSnapshot({pulseVersion:1,cycleVersion:9,cycleIndex:3,
  rules:PULSE_PRESETS.classic,state:createPulseState(9)});
 assert.equal(recording.rules.sourceMode,'square');
 assert.equal(recording.rules.squareImpact,5);
 assert.equal(pulseSnapshotCycleIndex(recording),0);
});
