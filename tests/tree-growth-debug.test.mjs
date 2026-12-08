import test from 'node:test';
import assert from 'node:assert/strict';
import {createTreeState,runTreeGeneration} from '../js/simulations/tree.js';
import {treeModeRules,DEFAULT_TREE_RULES} from '../js/tree-settings.js';
import {treeGrowthSeason,treeGrowthSummary,treeGrowthEvents,treeGrowthActivity,treeGrowthActivities} from '../js/tree-growth-debug.js';
import {createExperimentalSimulationFlags} from '../js/experimental-simulations.js';
import {defaultWorkspaceSettings,defaultSimulationPreferences,serializeWorkspaceSettings,deserializeWorkspaceSettings,validateWorkspaceSettings} from '../js/workspace-settings.js';
const palette=['#101815','#9b6a45','#426b35','#86d669','#ce3b55','#edce64','#aa69ca','#e5d9b8'];
const fixture=()=>({version:1,n:81,steps:10,roots:1,tips:[],living:{version:15,phase:'renewal',clock:10,seasonClock:10,seasonLength:1200,nodes:[{x:40,y:80,px:40,py:80,parent:-1,order:0,base:3,width:3,bend:0},{x:40,y:60,px:40,py:60,parent:0,order:0,base:2,width:2,bend:0}],leaves:[],fruits:[],fallingLeaves:[],groundLeaves:[],fallenFruits:[],budSites:[]}});
const rules=treeModeRules(DEFAULT_TREE_RULES,'living-h');
test('season labels follow the real clock only on supported enabled seasons',()=>{
 assert.equal(treeGrowthSeason(createTreeState(81),rules),'foundation');
 const s=fixture();for(const [clock,label]of [[0,'spring'],[1200,'summer'],[2400,'autumn'],[3600,'winter'],[4800,'spring']]){s.living.seasonClock=clock;assert.equal(treeGrowthSeason(s,rules),label);}
 s.living.phase='foundation';assert.equal(treeGrowthSeason(s,rules),'foundation');assert.equal(treeGrowthSeason(s,{...rules,seasonsEnabled:false}),'off');s.living.version=4;assert.equal(treeGrowthSeason(s,rules),'off');
});
test('growth events are based on actual changes, not just available controls',()=>{
 const s=fixture(),before=treeGrowthSummary(s,rules),after=structuredClone(s);after.steps++;after.living.clock++;assert.deepEqual(treeGrowthEvents(before,treeGrowthSummary(after,rules)),[]);
 after.living.nodes[1].y=59;after.living.nodes[1].width=2.1;after.living.nodes[1].bend=.1;after.living.nodes.push({x:45,y:55,px:45,py:55,parent:1,order:1,base:1,width:1,bend:0});after.living.budSites.push({born:11});
 assert.deepEqual(treeGrowthEvents(before,treeGrowthSummary(after,rules)),['trunk','branches','thickening','bending','buds']);assert.deepEqual(treeGrowthEvents(treeGrowthSummary(after,rules),before),[]);
});
test('visible leaf/fruit growth, landing, shedding and decay are detected; density zero hides their events',()=>{
 const s=fixture(),before=treeGrowthSummary(s,rules);s.steps++;s.living.clock++;s.living.leaves=[{node:1,born:0,seed:0,blades:Array.from({length:7},()=>({age:30,cycle:0}))}];s.living.fruits=[{node:1,seed:1,age:20},{node:1,seed:2,age:300},{node:1,seed:3,age:700}];s.living.fallingLeaves=[{seed:0,shape:0,born:5}];s.living.groundLeaves=[{seed:1,shape:0,born:-300}];s.living.fallenFruits=[{seed:0,born:2},{seed:1,born:1,landedAt:4}];
 const events=treeGrowthEvents(before,treeGrowthSummary(s,rules));for(const key of ['leaves','flowers','fruit_growth','ripening','leaf_fall','leaf_ground','fruit_fall','fruit_ground','decay'])assert(events.includes(key),key);
 const hidden=treeGrowthEvents(before,treeGrowthSummary(s,{...rules,leafDensity:0,flowerDensity:0,fruitDensity:0}));assert.deepEqual(hidden,[]);
});
test('inspection is read-only and produces identical drawings and runtime with or without sampling',()=>{
 const n=41,brush={color:palette[1],rainbow:false};let a={state:createTreeState(n,1234),board:Array.from({length:n*n},()=>({k:0,v:0,isGold:false}))},b=structuredClone(a),last;
 for(let i=0;i<1000;i++){for(const scene of [a,b]){const r=runTreeGeneration({n,currentPalette:palette,currentBoardState:scene.board},scene.state,rules,brush);scene.board=r.nextBoardState;scene.state=r.nextTreeState;}const snapshot=structuredClone(a.state),current=treeGrowthSummary(a.state,rules);treeGrowthEvents(last,current);treeGrowthSeason(a.state,rules);assert.deepEqual(a.state,snapshot);last=current;}
 assert.deepEqual(a,b);
});
test('debug is off by default, boolean validated and stored in profile settings',()=>{
 const flags=createExperimentalSimulationFlags({storage:{getItem:()=>null,setItem(){}}});assert.equal(flags.visible('treeGrowthDebug'),false);flags.set('treeGrowthDebug',true);assert(flags.visible('treeGrowthDebug'));
 const settings=defaultWorkspaceSettings();settings.simulationPreferences=defaultSimulationPreferences();assert.equal(settings.simulationPreferences.treeGrowthDebug,false);settings.simulationPreferences.treeGrowthDebug=true;assert.equal(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).simulationPreferences.treeGrowthDebug,true);settings.simulationPreferences.treeGrowthDebug='true';assert.throws(()=>validateWorkspaceSettings(settings));
});

test('one main activity replaces overlapping details and respects visible density',()=>{
 const s=fixture(),before=treeGrowthSummary(s,rules);s.steps++;s.living.clock++;s.living.nodes[1].width+=.1;s.living.nodes[1].bend=.2;
 assert.equal(treeGrowthActivity(before,treeGrowthSummary(s,rules)),'shaping');
 s.living.fallingLeaves=[{seed:0,shape:0,born:5}];assert.equal(treeGrowthActivity(before,treeGrowthSummary(s,rules)),'shedding');
 assert.equal(treeGrowthActivity(before,treeGrowthSummary(s,{...rules,leafDensity:0})),'shaping');assert.equal(treeGrowthActivity(null,null),'ready');
});

test('compact reproductive summaries describe only the visible activity',()=>{
 const s=fixture();s.living.fruits=[{node:1,seed:1,age:20}];assert.equal(treeGrowthActivity(null,treeGrowthSummary(s,rules)),'flowering');
 assert.equal(treeGrowthActivity(null,treeGrowthSummary(s,{...rules,flowerDensity:0})),'quiet');
 s.living.fruits[0].age=300;assert.equal(treeGrowthActivity(null,treeGrowthSummary(s,rules)),'fruiting');
});

test('thickening and bending stay visible alongside leaves, fruit and shedding',()=>{
 const s=fixture(),previous=treeGrowthSummary(s,rules);s.steps++;s.living.clock++;s.living.nodes[1].width+=.1;s.living.nodes[1].bend=.2;
 s.living.fruits=[{node:1,seed:1,age:300}];assert.deepEqual(treeGrowthActivities(previous,treeGrowthSummary(s,rules)),['shaping','fruiting']);
 s.living.fallingLeaves=[{seed:0,shape:0,born:5}];assert.deepEqual(treeGrowthActivities(previous,treeGrowthSummary(s,rules)),['shaping','shedding']);
 const old=treeGrowthSummary(s,rules);s.steps++;s.living.clock++;s.living.nodes[1].bend=.1;assert(treeGrowthEvents(old,treeGrowthSummary(s,rules)).includes('bending'),'motion toward a straighter branch also counts as bending');
});
