import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createTreeState,runTreeGeneration,restoreTreeState} from '../js/simulations/tree.js';import {treeModeRules,DEFAULT_TREE_RULES,updateTreePreferences,validateTreeRules} from '../js/tree-settings.js';import {defaultWorkspaceSettings,serializeWorkspaceSettings,deserializeWorkspaceSettings} from '../js/workspace-settings.js';
const palette=['#101815','#9b6a45','#426b35','#86d669','#ce3b55','#edce64','#aa69ca','#e5d9b8'],brush={color:palette[1],rainbow:false};
const fresh=(n=61,seed=1234)=>({n,state:createTreeState(n,seed),board:Array.from({length:n*n},()=>({k:0,v:0,isGold:false}))});
function advance(scene,count,rules){let {n,state,board}=scene;for(let i=0;i<count;i++){const r=runTreeGeneration({n,currentPalette:palette,currentBoardState:board},state,rules,brush);state=r.nextTreeState;board=r.nextBoardState;}return {n,state,board};}
test('the checkbox defaults Off, is independent for F/H and survives profile export',()=>{
 let prefs=DEFAULT_TREE_RULES;for(const mode of ['living-f','living-h'])assert.equal(treeModeRules(prefs,mode).centralLeader,false);
 prefs=updateTreePreferences(prefs,{...treeModeRules(prefs,'living-f'),centralLeader:true});assert(treeModeRules(prefs,'living-f').centralLeader);assert(!treeModeRules(prefs,'living-h').centralLeader);assert(!Object.hasOwn(prefs.living,'centralLeader'));assert(!Object.hasOwn(treeModeRules(prefs,'living-a'),'centralLeader'));
 prefs=updateTreePreferences(prefs,{...treeModeRules(prefs,'living-h'),centralLeader:true});prefs=updateTreePreferences(prefs,{...treeModeRules(prefs,'living-f'),centralLeader:false});assert(treeModeRules(prefs,'living-h').centralLeader);assert(!treeModeRules(prefs,'living-f').centralLeader);
 const settings=defaultWorkspaceSettings();settings.rules.tree=prefs;assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).rules.tree,prefs);
 assert.throws(()=>validateTreeRules({...treeModeRules(prefs,'living-h'),centralLeader:'true'}));assert.throws(()=>validateTreeRules({...treeModeRules(prefs,'living-g'),centralLeader:true}));
});
for(const [mode,golden]of [['living-f','21d649c744ea81fd3fee6a3eee8568cc0c4f344fd352a5aad71bb8aab7e149ae'],['living-h','656efd0e7d2b583e347d1ce486405447986f724a02659414350d30dbd213fece']]){
 test(mode+': Off preserves the exact pre-feature runtime, pixels and RNG',()=>{const {state,board}=advance(fresh(),1800,treeModeRules(DEFAULT_TREE_RULES,mode));assert.equal(createHash('sha256').update(JSON.stringify({state,board})).digest('hex'),golden);});
 test(mode+': On preserves initial growth, creates bounded supported leaders and replays mid-shoot exactly',()=>{
  const off=treeModeRules(DEFAULT_TREE_RULES,mode),on={...off,centralLeader:true};let a=fresh(81),b=fresh(81);do{a=advance(a,1,off);b=advance(b,1,on);assert.deepEqual(a,b);}while(a.state.living.phase==='foundation');
  let spawned=false;for(let i=0;i<1500;i++){b=advance(b,1,on);const leaders=b.state.tips.filter(t=>t.centralLeader);assert(leaders.length<=1);for(const tip of leaders){assert(tip.bud);assert(tip.budget<=b.n*.24);assert(b.state.living.nodes[tip.node].order>0);assert(Math.sin(tip.angle+b.state.living.nodes[tip.node].bend)<-.3);}
   if(leaders.length){spawned=true;break;}}
  assert(spawned,'an open center receives a leader');const copy=restoreTreeState(JSON.parse(JSON.stringify(b.state)));assert.deepEqual(advance(b,100,on),advance({...structuredClone(b),state:copy},100,on));
  const bad=structuredClone(b.state);bad.tips.find(t=>t.centralLeader).centralLeader='yes';assert.throws(()=>restoreTreeState(bad));
  const clock=b.state.living.clock,disabled=advance(b,700,off);assert(!disabled.state.living.budSites.some(site=>site.centralLeader&&site.born>clock));
 });
}
