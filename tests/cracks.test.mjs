import { DEFAULT_CRACKS_MATERIAL, validateCracksBrush, CRACKS_GROWTH_PRESETS, CONTOUR_LINE_COLORS, CRYSTAL_PATHS_ICON_PATH, TREE_CRACKS_ICON_PATH, DEFAULT_CRACKS_GROWTH, validateCracksGrowth, validateCracksMaterial } from '../js/cracks-settings.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {createCracksState,createCracksSession,restoreCracksState,runCracksGeneration,queueCracksGrowth,prepareCracksResume} from '../js/simulations/cracks.js';
const fixture=(n=81,color='darkest')=>({n,currentPalette:Array.from({length:23},(_,i)=>'#'+i.toString(16).padStart(6,'0')),cracksBrush:{color:color==='lightest'?'#000016':'#000000',rainbow:false},contourRules:{sensitivity:75,lineColor:'brush'},currentBoardState:Array.from({length:n*n},()=>({k:11,v:11,isGold:false}))});
const advance=(ctx,state,count)=>{for(let i=0;i<count;i++){const result=runCracksGeneration(ctx,state);ctx={...ctx,currentBoardState:result.nextBoardState};state=result.nextCracksState;}return {ctx,state};};
test('cracks branch gradually, preserve protected cells and do not mutate inputs',()=>{
 const ctx=fixture();ctx.currentBoardState[0].isGold=true;const original=structuredClone(ctx),state=createCracksState(ctx.n),saved=structuredClone(state);
 const first=runCracksGeneration(ctx,state);assert.deepEqual(ctx,original);assert.deepEqual(state,saved);
 assert(first.nextBoardState.filter(t=>t.k===0).length<=4);assert.equal(first.nextBoardState[0].isGold,true);
 let branching=false,board=ctx.currentBoardState,session=state;
 for(let i=0;i<120;i++){const next=runCracksGeneration({...ctx,currentBoardState:board},session);assert(next.nextCracksState.tips.length<=48);if(next.nextCracksState.roots===session.roots&&next.nextCracksState.tips.length>session.tips.length)branching=true;board=next.nextBoardState;session=next.nextCracksState;}
 assert(branching);assert(board.filter(t=>t.k===0).length>30);assert.equal(board[0].k,11);assert(board.every(t=>t.k>=0&&t.k<23&&t.k===t.v));
});
test('project/recipe checkpoint round trips resume the identical deterministic evolution',()=>{
 const initial=advance(fixture(),createCracksState(81,123),45);
 const savedBoard=JSON.parse(JSON.stringify(initial.ctx.currentBoardState)),savedState=JSON.parse(JSON.stringify(initial.state));
 const uninterrupted=advance(initial.ctx,initial.state,70);
 const resumed=advance({...initial.ctx,currentBoardState:savedBoard},restoreCracksState(savedState),70);
 assert.deepEqual(resumed,uninterrupted);
});
test('empty and gold boards stay unchanged, light lines work and changed board sizes restart safely',()=>{
 for(const n of [1,2,9,249]){const ctx=fixture(n);ctx.currentBoardState.forEach(t=>{t.k=t.v=0;});const result=advance(ctx,createCracksState(n),5);assert.deepEqual(result.ctx.currentBoardState,ctx.currentBoardState);}
 const gold=fixture(21);gold.currentBoardState.forEach(t=>t.isGold=true);assert.deepEqual(advance(gold,createCracksState(21),20).ctx.currentBoardState,gold.currentBoardState);
 const light=advance(fixture(21,'lightest'),createCracksState(21),10);assert(light.ctx.currentBoardState.some(t=>t.k===22));
 assert.equal(runCracksGeneration(fixture(9),createCracksState(21)).nextCracksState.n,9);
 for(const invalid of [{...createCracksState(9),random:0},{...createCracksState(9),tips:[{x:NaN,y:0,angle:0,age:0}]},{...createCracksState(9),tips:Array(49).fill({x:0,y:0,angle:0,age:0})}])assert.throws(()=>restoreCracksState(invalid));
});
const source=readFileSync(new URL('../js/app.js',import.meta.url),'utf8');
function harness(){const c=vm.createContext({TREE_CRACKS_ICON_PATH,CRYSTAL_PATHS_ICON_PATH,C:{PALETTES:[{}]},validateCracksBrush,replayCracksBrush:null,selectedColor:null,isRainbowModeActive:false,activePaletteIndex:0,updateColorPickerButtonUI(){},updateGlowEffect(){},CONTOUR_LINE_COLORS,DEFAULT_CRACKS_GROWTH,validateCracksGrowth,replayCracksGrowth:null,prepareCracksResume,createCracksState,createCracksSession,restoreCracksState,runCracksGeneration,validateCracksMaterial,replayCracksMaterial:null,isMacroPlaying:false,isExecutingMacroCommand:false,n:21,contourMode:'contours',cracksState:null,contourRules:{sensitivity:75,lineColor:'darkest',material:{enabled:false,strength:80}},armedSimulation:null,isLifePlaying:false,dom:{btnContour:{dataset:{},querySelector:()=>null,classList:{toggle(){}},setAttribute(){}}},getText:k=>k,recordLiveSimulationRules:()=>{c.recorded=c.getContourRecordingRules();},Simulations:{runContourGeneration:()=>['original']}});
 c.armSimulation=sim=>{c.armedSimulation=sim;if(sim==='contour'){c.contourMode='cracks';c.cracksState=null;}};
 vm.runInContext(source.slice(source.indexOf('function getCracksBrush()'),source.indexOf('function nextEvolutionMode(')),c);return c;}
test('paused contour cycle includes Off, live cycle skips Off, and snapshots preserve rules and tips',()=>{
 const c=harness();c.cycleContourMode();assert.equal(c.armedSimulation,'contour');assert.equal(c.contourMode,'cracks');c.runContourEvolution(fixture(21));const snapshot=JSON.parse(JSON.stringify(c.getContourSnapshot()));assert(snapshot.cracksState.steps>0);
 c.cycleContourMode();assert.equal(c.contourMode,'contours');assert.deepEqual(c.runContourEvolution(fixture(21)),['original']);c.cycleContourMode();assert.equal(c.armedSimulation,null);c.restoreContourSnapshot(snapshot);assert.equal(c.contourMode,'cracks');assert.deepEqual(JSON.parse(JSON.stringify(c.getContourSnapshot())),snapshot);
 c.isLifePlaying=true;c.cycleContourMode();assert.equal(c.contourMode,'contours');assert.equal(c.armedSimulation,'contour');c.cycleContourMode();assert.equal(c.recorded.mode,'cracks');assert.equal(c.recorded.cracksState.steps,0);assert(c.isLifePlaying);
 assert.throws(()=>c.validateContourSnapshot({...snapshot,mode:'unknown'}));assert.throws(()=>c.validateContourSnapshot({...snapshot,rules:{...snapshot.rules,material:{enabled:true,strength:101}}}));
});

test('legacy contour recordings select original contours despite the new default',()=>{
 const c=harness();c.currentSortMethod='luminance';
 vm.runInContext(source.slice(source.indexOf('function applyMacroRules('),source.indexOf('function executeMacroAction(')),c);
 c.applyMacroRules('Armed: contour | Sort: luminance | Rules: No specific rules mapping');assert.equal(c.contourMode,'contours');
 c.cycleContourMode();c.applyMacroRules('Armed: contour | Sort: luminance | Rules: {"sensitivity":75,"lineColor":"darkest"}');assert.equal(c.contourMode,'contours');
});

test('exhausted cracks restart inside newly painted material after Pause/Play, without changing the paused board',()=>{
 let {ctx,state}=advance(fixture(21),createCracksState(21),500);assert.equal(state.tips.length,0);assert.equal(state.roots,3);
 const changes=[];for(let y=7;y<14;y++)for(let x=7;x<14;x++){const i=y*21+x;ctx.currentBoardState[i]={k:12,v:12,isGold:false};changes.push({i,k:12});}
 const painted=structuredClone(ctx.currentBoardState),dead=advance(ctx,state,20);assert.deepEqual(dead.ctx.currentBoardState,painted,'reproduces the exhausted original state');
 const queued=queueCracksGrowth(ctx,state,changes);assert.deepEqual(ctx.currentBoardState,painted);assert.equal(queued.roots,0);assert(queued.pendingSeed!==null);assert.equal(state.roots,3);
 const resumed=advance(ctx,queued,8);assert.notDeepEqual(resumed.ctx.currentBoardState,painted);assert(resumed.ctx.currentBoardState.some((tile,i)=>tile.k===0&&painted[i].k!==0));
 const saved=JSON.parse(JSON.stringify(queued));assert.deepEqual(advance(ctx,restoreCracksState(saved),8),resumed);
});
test('renewal is independent of brush packet grouping and ignores line-colored or protected targets',()=>{
 const ctx=fixture(21),state=createCracksState(21),a=[{i:250,k:11},{i:249,k:11}],b=[{i:247,k:11},{i:248,k:11}];
 assert.deepEqual(queueCracksGrowth(ctx,queueCracksGrowth(ctx,state,a),b),queueCracksGrowth(ctx,state,[...a,...b]));
 ctx.currentBoardState[50]={k:0,v:0,isGold:false};ctx.currentBoardState[51].isGold=true;
 assert.deepEqual(queueCracksGrowth(ctx,state,[{i:50,k:0},{i:51,k:11}]),state);
 const legacy={...state,version:1,roots:3};delete legacy.pendingSeed;
 assert.strictEqual(queueCracksGrowth(ctx,legacy,a),legacy,'old recordings keep version-1 behavior');
 assert.deepEqual(advance(ctx,legacy,10),advance(ctx,restoreCracksState(JSON.parse(JSON.stringify(legacy))),10));
 assert.throws(()=>restoreCracksState({...state,pendingSeed:441}));
});

test('version-1 recipes retain the board and random cursor captured from the original engine',()=>{
 const ctx=fixture(41),legacy={version:1,n:41,random:123,steps:0,roots:0,tips:[]};
 const result=advance(ctx,legacy,100);
 const hash=createHash('sha256').update(JSON.stringify({board:result.ctx.currentBoardState,state:result.state})).digest('hex');
 assert.equal(hash,'b7b0358bcb508c9b35a57dd931b5822ed82e7ac7924614ffee699e08868358b2');
});

test('drawing history retains current Cracks preferences while explicit snapshots still restore recorded settings',()=>{
 const c=harness();c.armSimulation('contour');
 c.contourRules={sensitivity:75,lineColor:'darkest',material:{enabled:true,strength:100}};
 c.runContourEvolution(fixture(21));const old=JSON.parse(JSON.stringify(c.getContourSnapshot()));
 c.contourRules={sensitivity:75,lineColor:'lightest'}; // Current default: no material influence.
 c.restoreContourSnapshot(old,{preservePreferences:true});
 assert.equal(c.getContourSnapshot().material.strength,0);assert.equal(c.contourRules.lineColor,'lightest');
 assert.deepEqual(JSON.parse(JSON.stringify(c.cracksState)),old.cracksState,'art history still restores tips and the random cursor');
 c.contourRules.material={enabled:false,strength:65};c.restoreContourSnapshot(old,{preservePreferences:true});
 assert.deepEqual(JSON.parse(JSON.stringify(c.getContourSnapshot().material)),{enabled:false,strength:65});
 c.restoreContourSnapshot(old);assert.equal(c.getContourSnapshot().material.strength,100,'project loading retains its recorded settings');
 c.contourRules.material={enabled:false,strength:40};c.isMacroPlaying=true;c.restoreContourSnapshot(old,{preservePreferences:true});
 assert.equal(c.getContourSnapshot().material.strength,100,'macro uses the recorded effective material');
 assert.equal(c.contourRules.material.enabled,false,'macro does not replace the user preference');
});

test('new growth preferences survive old drawing snapshots, while macro overrides remain temporary',()=>{
 const c=harness();c.armSimulation('contour');
 const oldGrowth={branchChance:100,branchInterval:2,curvature:200};c.contourRules.growth=oldGrowth;
 const old=JSON.parse(JSON.stringify(c.getContourSnapshot()));delete c.contourRules.growth;
 c.restoreContourSnapshot(old,{preservePreferences:true});assert.deepEqual(JSON.parse(JSON.stringify(c.getCracksGrowth())),DEFAULT_CRACKS_GROWTH);
 const current={branchChance:25,branchInterval:30,curvature:0};c.contourRules.growth=current;c.restoreContourSnapshot(old,{preservePreferences:true});assert.deepEqual(JSON.parse(JSON.stringify(c.getCracksGrowth())),current);
 c.restoreContourSnapshot(old);assert.deepEqual(JSON.parse(JSON.stringify(c.getCracksGrowth())),oldGrowth);
 c.contourRules.growth=current;c.isMacroPlaying=true;c.restoreContourSnapshot(old,{preservePreferences:true});assert.deepEqual(JSON.parse(JSON.stringify(c.getCracksGrowth())),oldGrowth);assert.deepEqual(c.contourRules.growth,current);
 const legacy=JSON.parse(JSON.stringify(old));delete legacy.growth;delete legacy.rules.growth;c.restoreContourSnapshot(legacy);assert.deepEqual(JSON.parse(JSON.stringify(c.getCracksGrowth())),DEFAULT_CRACKS_GROWTH);assert.deepEqual(c.contourRules.growth,current);
});

test('recorded preset values and legacy material overrides are independent of the new default',()=>{
 const c=harness();c.armSimulation('contour');
 for(const p of CRACKS_GROWTH_PRESETS){c.contourRules.growth={...p.values};const rules=JSON.parse(JSON.stringify(c.getContourRecordingRules()));assert.deepEqual(rules.growth,p.values);assert(!JSON.stringify(rules).includes(p.id));}
 const legacy=JSON.parse(JSON.stringify(c.getContourSnapshot()));delete legacy.growth;delete legacy.rules.growth;delete legacy.rules.material;legacy.material={enabled:true,strength:40};
 c.contourRules={sensitivity:75,lineColor:'darkest'};c.isMacroPlaying=true;c.restoreContourSnapshot(legacy);
 assert.equal(c.getCracksMaterial().enabled,true,'old recorded material On overrides the new Off default');assert.equal(c.contourRules.material,undefined,'replay does not turn user preference On');assert.deepEqual(JSON.parse(JSON.stringify(c.getCracksGrowth())),DEFAULT_CRACKS_GROWTH);
 c.isMacroPlaying=false;c.replayCracksMaterial=null;c.replayCracksGrowth=null;assert.equal(c.getCracksMaterial().enabled,false);
});

test('fresh human entries seed before recording; replay and engine defaults remain deterministic',()=>{
 const c=harness();let draws=0;
 c.crypto={getRandomValues:values=>{values[0]=++draws*1234567;return values;}};
 const engine=readFileSync(new URL('../js/simulations/cracks.js',import.meta.url),'utf8');
 vm.runInContext(engine.slice(engine.indexOf('export function createCracksSession('),engine.indexOf('export function restoreCracksState(')).replace('export ',''),c);
 c.dom.btnPlayPauseLife={};c.dom.btnStepForward={};c.dom.btnContour.id='btnContour';c.dom.btnContour.classList.remove=()=>{};c.dom.btnContour.classList.add=()=>{};c.isMacroLoaded=false;
 for(const key of ['updateNudgeButtonUI','updateBrightnessEvoButtonUI','updateDlaButtonUI','updateErosionButtonUI','updateBreatheEvoButtonUI','updateBrushAnchorIndicator','updateGameOfLifeButtonUI','updateChiFlowButtonUI'])c[key]=()=>{};
 vm.runInContext(source.slice(source.indexOf('function armSimulation('),source.indexOf('      function setBrushMode(')),c);
 c.armSimulation('contour');const first=JSON.parse(JSON.stringify(c.getContourRecordingRules()));assert.equal(first.cracksState.random,1234567);assert.equal(first.cracksState.steps,0);
 const ctx=fixture(21),expected=runCracksGeneration(ctx,first.cracksState);assert.deepEqual(c.runContourEvolution(ctx),expected.nextBoardState);assert.deepEqual(JSON.parse(JSON.stringify(c.cracksState)),expected.nextCracksState);
 c.armSimulation('brightnessEvo');c.armSimulation('contour');assert.equal(c.cracksState.random,2469134);assert.equal(draws,2);
 c.isLifePlaying=true;c.contourMode='contours';c.cycleContourMode();assert.equal(c.recorded.cracksState.random,3703701);assert.equal(c.recorded.cracksState.steps,0);
 c.isLifePlaying=false;c.isExecutingMacroCommand=true;c.armSimulation('brightnessEvo');c.armSimulation('contour');assert.equal(c.cracksState,null);assert.equal(draws,3,'macro does not draw entropy');
 c.restoreContourSnapshot({mode:'cracks',rules:first,cracksState:first.cracksState});assert.equal(c.cracksState.random,1234567);assert.equal(draws,3);
 assert.equal(createCracksState(21).random,0x51f15e,'legacy fallback is unchanged');
});

test('Cracks snapshots and new recordings always carry the brush source',()=>{
 const c=harness();c.contourMode='cracks';c.selectedColor='#123456';
 const recorded=c.getContourRecordingRules();assert.equal(recorded.lineColor,'brush');assert.equal(recorded.brush.color,'#123456');
 const snapshot=c.getContourSnapshot();assert.equal(snapshot.rules.lineColor,'brush');assert.equal(snapshot.brush.color,'#123456');
});


test('resized boards never serialize a Cracks runtime from the previous dimensions',()=>{
 const c=harness();c.contourMode='cracks';c.cracksState=createCracksState(21);const original=JSON.stringify(c.cracksState);
 c.n=27;assert.equal(c.getContourSnapshot().cracksState,null);assert.equal(c.getContourRecordingRules().cracksState.n,27);assert.equal(JSON.stringify(c.cracksState),original);
 c.n=21;assert.equal(c.getContourSnapshot().cracksState.n,21,'old-size history still retains its runtime');
});


test('Undo into another growth area retains preferences but renews incompatible tips without changing the random cursor',()=>{
 const c=harness();c.contourMode='cracks';c.armedSimulation='contour';c.contourRules.growth={...DEFAULT_CRACKS_GROWTH,area:'dead'};
 const old={...createCracksState(21,9981),steps:8,roots:3,tips:[{x:4,y:4,angle:0,age:5}]};
 c.restoreContourSnapshot({mode:'cracks',rules:{sensitivity:75,lineColor:'brush'},growth:DEFAULT_CRACKS_GROWTH,cracksState:old},{preservePreferences:true});
 assert.equal(c.getCracksGrowth().area,'dead');assert.equal(c.cracksState.random,9981);assert.equal(c.cracksState.roots,0);assert.equal(c.cracksState.tips.length,0);assert.equal(old.tips.length,1,'history snapshot remains immutable');
});

function cycleHarness(){
 const c=harness(),ctx=fixture(21),events=[];Object.assign(c,{DEFAULT_CRACKS_MATERIAL,isMacroLoaded:false,isBreathing:false,boardState:ctx.currentBoardState,palette:()=>ctx.currentPalette,settingsProfiles:null,persistWorkspaceSettings(){},getWorkspaceSettings:()=>({rules:{contour:c.contourRules}}),getSimulationRecordingDetails:()=>JSON.stringify(c.getContourRecordingRules()),window:{logArtEvent:(name,details)=>events.push({name,details})}});c.C.PALETTES[0].originalColors=ctx.currentPalette;
 vm.runInContext(source.slice(source.indexOf('function nextEvolutionMode('),source.indexOf('function cycleBrightnessEvoMode(')),c);return {c,events};
}
test('human Cracks cycles Whole board / Dead cells / Tree / Off while paused, starts on Whole board and never paints',()=>{
 const {c,events}=cycleHarness();c.contourRules.growth={...DEFAULT_CRACKS_GROWTH,area:'dead'};const original=JSON.stringify(c.boardState);
 for(const expected of ['all','dead','tree','off','all']){c.toggleCracksSimulation();assert.equal(c.armedSimulation===null?'off':c.getCracksGrowth().area??'all',expected);assert.equal(c.dom.btnContour.dataset.cracksArea,expected==='off'?'all':expected);assert.equal(JSON.stringify(c.boardState),original);}
 assert(events.some(e=>e.name==='Cracks Mode Changed'&&JSON.parse(e.details).mode==='off'));
 assert(events.filter(e=>e.name==='SIMULATION_RULES').length>=3);
});
test('live Cracks cycling skips Off without pause, re-arm, painting or generation/cursor reset',()=>{
 const {c}=cycleHarness();c.armedSimulation='contour';c.contourMode='cracks';c.isLifePlaying=true;c.currentGenerationCount=35;c.cracksState={...createCracksState(21,7788),steps:9};const original=JSON.stringify(c.boardState);
 c.pauseLife=()=>{throw Error('live mode change must not pause');};c.armSimulation=()=>{throw Error('live mode change must not re-arm');};c.togglePlayPauseLife=()=>{throw Error('live mode change must not restart');};
 for(const expected of ['dead','tree','all','dead','tree','all']){c.toggleCracksSimulation();assert.equal(c.getCracksGrowth().area??'all',expected);assert(c.isLifePlaying);assert.equal(c.currentGenerationCount,35);assert.equal(c.cracksState.random,7788);assert.equal(c.cracksState.steps,9);assert.equal(JSON.stringify(c.boardState),original);assert.equal(c.recorded.growth.area??'all',expected);}
});
