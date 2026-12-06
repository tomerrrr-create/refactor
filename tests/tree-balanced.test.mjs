import test from 'node:test';
import assert from 'node:assert/strict';
import {balancedTreeWidths} from '../js/simulations/tree-thickening.js';
import {createTreeState,runTreeGeneration,restoreTreeState} from '../js/simulations/tree.js';
import {DEFAULT_TREE_LIVING_RULES,DEFAULT_TREE_RULES,treeModeRules,updateTreePreferences} from '../js/tree-settings.js';
import {defaultWorkspaceSettings,serializeWorkspaceSettings,deserializeWorkspaceSettings} from '../js/workspace-settings.js';
const palette=['#101815','#9b6a45','#426b35','#86d669'],brush={color:palette[1],rainbow:false};
const rules={...DEFAULT_TREE_LIVING_RULES,mode:'living-f',leafDensity:0};
const fresh=()=>({n:81,state:createTreeState(81,1234),board:Array.from({length:81*81},()=>({k:0,v:0,isGold:false}))});
function advance(scene,count,tuning=rules){let {n,state,board}=scene;for(let i=0;i<count;i++){const next=runTreeGeneration({n,currentPalette:palette,currentBoardState:board},state,tuning,brush);state=next.nextTreeState;board=next.nextBoardState;}return {n,state,board};}
test('F shares Living growth and E foliage/season preferences, including profile serialization',()=>{
 const prefs=updateTreePreferences(DEFAULT_TREE_RULES,{...rules,seasonsEnabled:true,seasonLength:600,leafDensity:70,bendingDelay:500});
 assert.equal(treeModeRules(prefs).mode,'living-f');assert.equal(treeModeRules(prefs,'living-e').leafDensity,70);assert.equal(treeModeRules(prefs,'living-e').seasonLength,600);
 assert.equal(treeModeRules(prefs,'living-a').bendingDelay,500);assert(!Object.hasOwn(prefs.living,'leafDensity'));
 const settings=defaultWorkspaceSettings();settings.rules.tree=prefs;assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).rules.tree,prefs);
});
test('F retains E foundation pixels, tips and RNG exactly before renewal',()=>{
 let f=fresh(),e=fresh();
 do{f=advance(f,1);e=advance(e,1,{...rules,mode:'living-e'});assert.deepEqual(f.board,e.board);assert.deepEqual(f.state.tips,e.state.tips);assert.equal(f.state.random,e.state.random);}while(f.state.living.phase!=='renewal');
 assert.equal(f.state.living.version,13);
});
test('F preserves taper as wood matures and lets daughters contribute to support within bounds',()=>{
 const node=(base,parent,order)=>({base,width:base,parent,root:0,order,born:0});
 const living={clock:6000,nodes:[node(10,-1,0),node(6,0,1),node(6,0,1),node(3,1,2),node(3,1,2),node(.6,3,6)]};
 const widths=balancedTreeWidths(living,249,35);
 assert(widths[0]<20);assert(Math.abs(widths[0]/widths[1]-10/6)<1e-10,'foundation proportions persist');assert(widths[5]<1.2,'tips stay fine');
 const before=widths[1];living.nodes.push(node(5,1,2),node(5,1,2));const loaded=balancedTreeWidths(living,249,35);
 assert(loaded[1]>before,'additional mature daughter wood strengthens its supporting branch');assert(loaded[1]<=living.nodes[1].base*2.2);
});
test('F limits late trunk expansion, preserves gold and resumes seasons/wood/foliage exactly',()=>{
 const tuning={...rules,leafDensity:35,seasonsEnabled:true,seasonLength:600};const initial=fresh();initial.board[2]={k:2,v:2,isGold:true};
 const grown=advance(initial,2200,tuning),l=grown.state.living;
 assert(l.nodes[0].width<l.nodes[0].base*2.2);assert(l.nodes[0].width>l.nodes[0].base);assert(l.nodes.some(v=>v.born>0));assert(l.leaves.length>0);assert(l.seasonClock>0);assert.deepEqual(grown.board[2],initial.board[2]);
 const restored={...structuredClone(grown),state:restoreTreeState(JSON.parse(JSON.stringify(grown.state)))};
 assert.deepEqual(advance(restored,100,tuning),advance(grown,100,tuning));
 const bare=advance(fresh(),900,{...rules,thickening:0});assert(bare.state.living.nodes.every(v=>v.width===v.base),'zero disables thickening entirely');
});
