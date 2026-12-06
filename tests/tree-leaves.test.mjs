import test from 'node:test';
import assert from 'node:assert/strict';
import {createTreeState,runTreeGeneration,restoreTreeState} from '../js/simulations/tree.js';
import {createTreeLayer,compactTree} from '../js/simulations/tree-bending.js';
import {drawTreeLeaves,leafPaletteIndex} from '../js/simulations/tree-leaves.js';
import {defaultWorkspaceSettings,serializeWorkspaceSettings,deserializeWorkspaceSettings} from '../js/workspace-settings.js';
import {DEFAULT_TREE_RULES,DEFAULT_TREE_LIVING_RULES,validateTreeRules,updateTreePreferences,treeModeRules,selectTreePreferencesMode} from '../js/tree-settings.js';
const palette=['#101815','#9b6a45','#426b35','#86d669'];
const brush={color:palette[1],rainbow:false},rules={...DEFAULT_TREE_LIVING_RULES,mode:'living-e'};
function fresh(n=81){return {n,state:createTreeState(n,1234),board:Array.from({length:n*n},()=>({k:0,v:0,isGold:false}))};}
function advance(scene,rules,count,selected=brush){let {n,state,board}=scene;for(let i=0;i<count;i++){const r=runTreeGeneration({n,currentPalette:palette,currentBoardState:board},state,rules,selected);state=r.nextTreeState;board=r.nextBoardState;}return {n,state,board};}
test('foliage preferences are E-only and remain separate from shared Living tuning',()=>{
 let prefs=updateTreePreferences(DEFAULT_TREE_RULES,{...rules,leafDensity:70});
 assert.equal(prefs.leafDensity,70);assert(!Object.hasOwn(prefs.living,'leafDensity'));
 assert.equal(treeModeRules(prefs).leafDensity,70);
 prefs=selectTreePreferencesMode(prefs,'living-a');assert(!Object.hasOwn(treeModeRules(prefs),'leafDensity'));
 prefs=updateTreePreferences(prefs,{...DEFAULT_TREE_LIVING_RULES,mode:'living-a',bending:20});
 assert.equal(treeModeRules(prefs,'living-e').leafDensity,70);assert.equal(treeModeRules(prefs,'living-e').bending,20);
 const workspace=defaultWorkspaceSettings();workspace.rules.tree=prefs;const restored=deserializeWorkspaceSettings(serializeWorkspaceSettings(workspace));assert.deepEqual(restored.rules.tree,prefs);
 assert.equal(validateTreeRules(rules).leafDensity,35);
 assert.throws(()=>validateTreeRules({...DEFAULT_TREE_LIVING_RULES,leafDensity:30}));
 for(const leafDensity of [-1,101,1.5])assert.throws(()=>validateTreeRules({...rules,leafDensity}));
});
test('zero foliage exactly preserves legacy E artwork, RNG and wood geometry in solid and Rainbow',()=>{
 for(const rainbow of [false,true]){
  const selected={...brush,rainbow};let initial=advance(fresh(),{...rules,leafDensity:0},1,selected);
  const old=structuredClone(initial);old.state.living.version=8;delete old.state.living.leaves;
  const bare=advance(initial,{...rules,leafDensity:0},1000,selected),legacy=advance(old,rules,1000,selected);
  assert.deepEqual(bare.board,legacy.board);assert.equal(bare.state.random,legacy.state.random);assert.deepEqual(bare.state.living.nodes,legacy.state.living.nodes);assert.equal(legacy.state.living.leaves,undefined);
 }
});
test('foliage grows on mature twigs, stays bounded and restores exact mid-leaf continuation',()=>{
 const grown=advance(fresh(),rules,1200),living=grown.state.living;
 assert.equal(living.version,12);assert(living.leaves.length>0);assert(living.leaves.length<=160);
 assert(living.leaves.every(leaf=>living.nodes[leaf.node].order>0&&leaf.born>=80));
 assert(grown.board.some(tile=>tile.k===3),'palette supplies contrasting leaf pixels');
 const copy=restoreTreeState(JSON.parse(JSON.stringify(grown.state)));assert.notEqual(copy.living.leaves,living.leaves);assert.notEqual(copy.living.leaves[0],living.leaves[0]);
 assert.deepEqual(advance({...structuredClone(grown),state:copy},rules,80),advance(grown,rules,80));
 for(const mutate of [s=>s.living.leaves[0].node=999999,s=>s.living.leaves[0].node=0,s=>s.living.leaves[0].seed=-1,s=>s.living.leaves[0].born=s.living.clock+1]){const bad=structuredClone(grown.state);mutate(bad);assert.throws(()=>restoreTreeState(bad));}
 const off=advance(grown,{...rules,leafDensity:0},1);assert(!off.board.some(tile=>tile.k===3),'turning density off erases the leaf layer');
});
test('leaf painting follows the branch pose and preserves wood, gold, pinned strokes and revealed underlay',()=>{
 const n=31,board=Array.from({length:n*n},()=>({k:0,v:0,isGold:false}));
 const living={version:9,clock:300,palette:[...palette],owned:[],pinned:[],leaves:[{node:1,born:80,seed:0}],nodes:[{x:10,y:20,px:10,py:20,width:1,base:1,parent:-1,order:0,ink:1},{x:10,y:12,px:10,py:12,width:.6,base:.6,parent:0,order:1,ink:1}]};
 const render=()=>{const layer=createTreeLayer({n,currentPalette:palette,currentBoardState:board},living);layer.erase();const result=layer.render((paint,underlay)=>drawTreeLeaves(living,n,palette,underlay,100,paint));layer.finish();return result;};
 const first=render();const greens=first.map((v,i)=>v.k===3?i:-1).filter(i=>i>=0);assert(greens.length>0);
 assert.equal(first[12*n+10].k,1,'leaf paint does not replace its supporting wood');
 const gold=greens[0],pinned=greens.at(-1);first[gold]={k:2,v:2,isGold:true};first[pinned]={k:2,v:2,isGold:false};living.pinned.push(pinned);
 living.nodes[1].px+=7;living.nodes[0].px+=7;
 const layer=createTreeLayer({n,currentPalette:palette,currentBoardState:first},living);layer.erase();const moved=layer.render((paint,underlay)=>drawTreeLeaves(living,n,palette,underlay,100,paint));layer.finish();assert.equal(moved[gold].k,2);assert(moved[gold].isGold);assert.equal(moved[pinned].k,2);
 assert(greens.some(i=>i!==gold&&i!==pinned&&moved[i].k===0),'old leaf pixels reveal the background');
 assert(moved.some((v,i)=>v.k===3&&!greens.includes(i)),'leaves follow their moved attachment');
});
test('palette choice contrasts wood/background, including a two-color fallback',()=>{
 assert.equal(leafPaletteIndex(palette,1,0),3);
 assert.equal(leafPaletteIndex(['#000000','#ffffff'],1,0),1);
 const tied=['#000000','#888888','#ff0000','#0000ff'];assert.equal(tied[leafPaletteIndex(tied,1,0)],'#0000ff');const reverseTied=[...tied].reverse();assert.equal(reverseTied[leafPaletteIndex(reverseTied,2,3)],'#0000ff');
 const reversed=[...palette].reverse();assert.equal(reversed[leafPaletteIndex(reversed,2,3)],palette[3]);
});
test('compaction retains and remaps foliage attachments',()=>{
 const living={version:9,nodes:[],budSites:[],leaves:[{node:13,born:80,seed:0}]};
 for(let i=0;i<8192;i++)living.nodes.push({x:20+i*.001,y:40,parent:i-1,root:0,order:i?1:0});
 const original=living.nodes[13].x;compactTree(living,[]);assert.equal(living.nodes[living.leaves[0].node].x,original);assert(living.nodes.length<5000);
});

test('decorative leaves do not consume wood-growth RNG or change early branch geometry',()=>{
 for(const rainbow of [false,true]){
  const selected={...brush,rainbow};
  const leafy=advance(fresh(),{...rules,leafDensity:35},1000,selected),bare=advance(fresh(),{...rules,leafDensity:0},1000,selected);
  assert(leafy.state.living.leaves.length>0);assert.equal(leafy.state.random,bare.state.random);assert.deepEqual(leafy.state.living.nodes,bare.state.living.nodes);
 }
});

test('attached leaf pairs unfold over time rather than appearing fully grown',()=>{
 const n=31,board=Array.from({length:n*n},()=>({k:0}));
 const living={clock:80,leaves:[{node:1,born:80,seed:0}],nodes:[{px:10,py:20,ink:1},{px:10,py:12,parent:0,ink:1}]};
 const counts=[];for(const age of [0,30,60,90,120]){living.clock=80+age;const painted=new Set();drawTreeLeaves(living,n,palette,board,100,(x,y)=>painted.add(y*n+x));counts.push(painted.size);}
 assert.equal(counts[0],0);assert(counts.at(-1)>0);assert(new Set(counts).size>1);
});
