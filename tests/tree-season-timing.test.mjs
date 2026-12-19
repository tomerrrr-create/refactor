import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {treeLifeAge,advanceTreeLifeAge,validateTreeLifeAge,treeSeasonTimingScale} from '../js/simulations/tree-season-time.js';
import {advanceTreeSeasons} from '../js/simulations/tree-seasons.js';
import {canopyBladeCycle} from '../js/simulations/tree-canopy-staggered.js';
import {createTreeState,restoreTreeState,runTreeGeneration} from '../js/simulations/tree.js';
import {DEFAULT_TREE_RULES,treeModeRules,updateTreePreferences,validateTreeRules,validateTreePreferences} from '../js/tree-settings.js';
const palette=['#101815','#9b6a45','#426b35','#86d669','#ce3b55','#edce64','#aa69ca','#e5d9b8'],brush={color:palette[1],rainbow:false};
const fresh=()=>({n:61,state:createTreeState(61,1234),board:Array.from({length:61*61},()=>({k:0,v:0,isGold:false}))});
function advance(s,count,rules){let {n,state,board}=s;for(let i=0;i<count;i++){const result=runTreeGeneration({n,currentPalette:palette,currentBoardState:board},state,rules,brush);state=result.nextTreeState;board=result.nextBoardState;}return {n,state,board};}
const digest=s=>createHash('sha256').update(JSON.stringify({board:s.board,state:s.state})).digest('hex');
test('new human rules record timing; old recipes keep original clocks and profiles contain no internal marker',()=>{
 const rules=treeModeRules(DEFAULT_TREE_RULES,'living-h');assert.equal(rules.seasonTimingVersion,1);
 const {seasonTimingVersion,...old}=rules;assert.equal(validateTreeRules(old).seasonTimingVersion,undefined);assert.equal(treeSeasonTimingScale({...old,seasonLength:300}),1);
 assert.equal(treeSeasonTimingScale({...rules,seasonLength:300}),4);assert.equal(treeSeasonTimingScale({...rules,seasonLength:3000}),.4);
 const prefs=updateTreePreferences(DEFAULT_TREE_RULES,rules);assert(!Object.hasOwn(prefs.lushH,'seasonTimingVersion'));
 assert.deepEqual(validateTreePreferences({...prefs,lushH:{...prefs.lushH,centralLeader:true}}),prefs);
 assert.throws(()=>validateTreeRules({...rules,seasonTimingVersion:2}));
});
test('seasonal particle age integrates live speed changes without repositioning or resetting on disable',()=>{
 const leaf={born:10};assert.equal(treeLifeAge(leaf,20),10);advanceTreeLifeAge(leaf,20,4);assert.equal(leaf.seasonAge,13);
 advanceTreeLifeAge(leaf,21,.4);assert.equal(leaf.seasonAge,13.4);advanceTreeLifeAge(leaf,22,1);assert.equal(leaf.seasonAge,14.4);validateTreeLifeAge(leaf,22);
 for(const seasonAge of [-1,Infinity,1000])assert.throws(()=>validateTreeLifeAge({...leaf,seasonAge},22));
 const legacy={born:10};advanceTreeLifeAge(legacy,20,1);assert.deepEqual(legacy,{born:10});
});
test('calendar still advances exactly once per generation for every supported length',()=>{
 for(const length of [300,600,1200,3000]){const l={version:15,seasonLength:length,seasonClock:0},rules={...treeModeRules(DEFAULT_TREE_RULES,'living-h'),seasonLength:length};for(let i=1;i<=length;i++){const season=advanceTreeSeasons(l,rules);assert.equal(season.name,i===length?'summer':'spring');assert.equal(season.timingScale??1,1200/length);}}
});
test('default 1200 and Seasons Off remain bit-for-bit equal to the unscaled engine',()=>{
 for(const mode of ['living-f','living-h'])for(const seasonsEnabled of [false,true]){const rules={...treeModeRules(DEFAULT_TREE_RULES,mode),seasonsEnabled},{seasonTimingVersion,...legacy}=rules;assert.equal(digest(advance(fresh(),1800,rules)),digest(advance(fresh(),1800,legacy)));}
});
test('short seasons thin H canopy in winter and exact checkpoints retain all fractional clocks',()=>{
 const rules={...treeModeRules(DEFAULT_TREE_RULES,'living-h'),seasonLength:300};let scene=fresh();const samples={};
 while((scene.state.living?.clock??0)<1200){scene=advance(scene,1,rules);const l=scene.state.living;if([600,900,1200].includes(l.clock)){const blades=l.leaves.flatMap(leaf=>leaf.blades.map((_,slot)=>canopyBladeCycle(leaf,slot)));samples[l.clock]=blades.filter(b=>b.phase!=='rest').length/blades.length;}}
 assert(samples[900]<.2,JSON.stringify(samples));assert(samples[1200]>.8,JSON.stringify(samples));assert(scene.state.living.groundLeaves.some(v=>v.seasonAge!==undefined));
 const restored=restoreTreeState(JSON.parse(JSON.stringify(scene.state)));assert.deepEqual(advance({...structuredClone(scene),state:restored},70,rules),advance(scene,70,rules));
 for(const tuning of [{...rules,seasonLength:3000},{...rules,seasonsEnabled:false},{...rules,seasonLength:1200}]){scene=advance(scene,80,tuning);restoreTreeState(scene.state);}
 const bad=structuredClone(scene.state);bad.living.groundLeaves[0].seasonAge=Infinity;assert.throws(()=>restoreTreeState(bad));
});
test('old short-season recordings retain the pre-change F/H artwork and runtime',()=>{
 const hashes={'living-f':'8816f256c2657911d9398d221146c4fe02e17411a974b7e7a0a3de79a5e8fba1','living-h':'ffbceb0ab84a115eabddf758c9f786931240f6ed44a8044d0494dd8c26a4c425'};
 for(const [mode,hash]of Object.entries(hashes)){const {seasonTimingVersion,agingEnabled,...rules}=treeModeRules(DEFAULT_TREE_RULES,mode);assert.equal(digest(advance(fresh(),1500,{...rules,trunkWidth:4.5,seasonsEnabled:true,seasonLength:300})),hash);}
});
