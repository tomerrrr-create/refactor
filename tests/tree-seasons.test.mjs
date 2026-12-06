import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {advanceTreeSeasons,treeSeasonAt,advanceSeasonalLeaf,seasonalLeafClock} from '../js/simulations/tree-seasons.js';
import {treeLeafCycle} from '../js/simulations/tree-leaf-cycle.js';
import {createTreeState,runTreeGeneration,restoreTreeState} from '../js/simulations/tree.js';
import {DEFAULT_TREE_RULES,DEFAULT_TREE_LIVING_RULES,validateTreeRules,updateTreePreferences,treeModeRules} from '../js/tree-settings.js';
import {defaultWorkspaceSettings,serializeWorkspaceSettings,deserializeWorkspaceSettings} from '../js/workspace-settings.js';
const palette=['#101815','#9b6a45','#426b35','#86d669'],brush={color:palette[1],rainbow:false},rules={...DEFAULT_TREE_LIVING_RULES,mode:'living-e'};
const fresh=()=>({n:81,state:createTreeState(81,1234),board:Array.from({length:81*81},()=>({k:0,v:0,isGold:false}))});
function advance(s,count,tuning=rules){let {n,state,board}=s;for(let i=0;i<count;i++){const r=runTreeGeneration({n,currentPalette:palette,currentBoardState:board},state,tuning,brush);state=r.nextTreeState;board=r.nextBoardState;}return {n,state,board};}
test('seasons default Off, stay E-only and round-trip independently of shared Living settings',()=>{
 const defaults=validateTreeRules(rules);assert.equal(defaults.seasonsEnabled,false);assert.equal(defaults.seasonLength,1200);
 let prefs=updateTreePreferences(DEFAULT_TREE_RULES,{...rules,seasonsEnabled:true,seasonLength:600});
 assert(!Object.hasOwn(prefs.living,'seasonsEnabled'));assert(!Object.hasOwn(prefs.living,'seasonLength'));
 prefs=updateTreePreferences(prefs,{...DEFAULT_TREE_LIVING_RULES,mode:'living-a',bending:20});assert.equal(treeModeRules(prefs,'living-e').seasonsEnabled,true);assert.equal(treeModeRules(prefs,'living-e').seasonLength,600);assert(!Object.hasOwn(treeModeRules(prefs),'seasonLength'));
 const workspace=defaultWorkspaceSettings();workspace.rules.tree=prefs;assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(workspace)).rules.tree,prefs);
 for(const bad of [{seasonsEnabled:1},{seasonsEnabled:'true'},{seasonLength:299},{seasonLength:350},{seasonLength:3100}])assert.throws(()=>validateTreeRules({...rules,...bad}));
 assert.throws(()=>validateTreeRules({...DEFAULT_TREE_LIVING_RULES,seasonsEnabled:true}));
});
test('season rates blend continuously, freeze when disabled and preserve phase on length changes',()=>{
 assert.deepEqual([0,600,1200,1800].map(t=>treeSeasonAt(t,600).name),['spring','summer','autumn','winter']);
 assert(treeSeasonAt(600,600).mature<treeSeasonAt(0,600).mature);assert.equal(treeSeasonAt(1800,600).rest,0);
 assert(Math.abs(treeSeasonAt(599,600).growth-treeSeasonAt(600,600).growth)<.001);
 const living={version:12,seasonClock:123,seasonLength:600};assert.equal(advanceTreeSeasons(living,{seasonsEnabled:false,seasonLength:600}),null);assert.equal(living.seasonClock,123);
 advanceTreeSeasons(living,{seasonsEnabled:false,seasonLength:1200});assert.equal(living.seasonClock,246);advanceTreeSeasons(living,{seasonsEnabled:true,seasonLength:1200});assert.equal(living.seasonClock,247);
});
test('leaf clocks remain individual, summer holds mature leaves and fractional autumn steps cannot skip shedding',()=>{
 const leaf={born:0,seed:0};const summer=advanceSeasonalLeaf({...leaf},200,treeSeasonAt(600,600),treeLeafCycle),winter=advanceSeasonalLeaf({...leaf},200,treeSeasonAt(1800,600),treeLeafCycle);
 assert(summer.cycle.phaseAge<200);assert(winter.cycle.phaseAge>200);
 const aging={...leaf,seasonOffset:.2};const first=advanceSeasonalLeaf(aging,640,treeSeasonAt(1200,600),treeLeafCycle);assert(first.shed);assert.notEqual(first.cycle.phaseAge,640);assert(!advanceSeasonalLeaf(aging,641,treeSeasonAt(1200,600),treeLeafCycle).shed);
 const resting={...leaf};advanceSeasonalLeaf(resting,700,treeSeasonAt(1800,600),treeLeafCycle);assert.equal(seasonalLeafClock(resting,700),699);
});
test('Off preserves the runtime-11 artwork/RNG baseline and explicit opt-in can adopt an old live tree',()=>{
 const initial=advance(fresh(),1);initial.state.living.version=11;delete initial.state.living.seasonClock;delete initial.state.living.seasonLength;
 const legacy=advance(initial,2199);assert.equal(createHash('sha256').update(JSON.stringify({board:legacy.board,state:legacy.state})).digest('hex'),'758b52e74e74c047f2acc3903d8732c55c60bcf85e9e2fd4c69064a6a2014d9d');
 const current=advance(fresh(),2200);assert.deepEqual(current.board,legacy.board);assert.equal(current.state.random,legacy.state.random);assert.deepEqual(current.state.living.nodes,legacy.state.living.nodes);assert.deepEqual(current.state.living.leaves,legacy.state.living.leaves);assert.equal(current.state.living.seasonClock,0);
 const adopted=advance(legacy,1,{...rules,seasonsEnabled:true,seasonLength:600});assert.equal(adopted.state.living.version,12);assert.equal(adopted.state.living.seasonLength,600);
});
test('summer foliage thins in winter, rebuds in spring and resumes exactly from a seasonal checkpoint',()=>{
 const tuning={...rules,seasonsEnabled:true,seasonLength:600};let grown=fresh();const samples={};
 const visible=state=>state.living.leaves.filter(leaf=>leaf.seed%100<35&&treeLeafCycle(leaf,seasonalLeafClock(leaf,state.living.clock)).phase!=='rest').length;
 for(const target of [1000,2200,2600]){while((grown.state.living?.clock??0)<target)grown=advance(grown,1,tuning);samples[target]=visible(grown.state);}
 assert(samples[1000]>0);assert(samples[2200]<samples[1000]/2);assert(samples[2600]>0);
 const copy=restoreTreeState(JSON.parse(JSON.stringify(grown.state)));assert.deepEqual(advance({...structuredClone(grown),state:copy},120,tuning),advance(grown,120,tuning));
 for(const mutate of [s=>s.living.seasonClock=99999,s=>s.living.seasonLength=350,s=>s.living.leaves[0].seasonOffset=NaN]){const bad=structuredClone(grown.state);mutate(bad);assert.throws(()=>restoreTreeState(bad));}
});
