import test from 'node:test';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {leafPaletteChoices,leafPaletteChoice,leafPaletteIndex} from '../js/simulations/tree-leaves.js';
import {drawCyclingTreeLeaves,updateTreeLeafCycle,treeLeafCycle,agingTreeLeafInk} from '../js/simulations/tree-leaf-cycle.js';
import {darkGroundLeafInk,updateTreeGroundLeaves,drawTreeGroundLeaves} from '../js/simulations/tree-leaf-ground.js';
import {createTreeState,runTreeGeneration,restoreTreeState} from '../js/simulations/tree.js';
import {DEFAULT_TREE_LIVING_RULES,DEFAULT_TREE_RULES,treeModeRules,updateTreePreferences,validateTreeRules} from '../js/tree-settings.js';
import {defaultWorkspaceSettings,serializeWorkspaceSettings,deserializeWorkspaceSettings} from '../js/workspace-settings.js';
const warn=console.warn;let palettes,groups;try{console.warn=()=>{};({PALETTES:palettes,PALETTE_GROUPS:groups}=await import('../js/constants.js'));}finally{console.warn=warn;}
const representatives=groups.map(group=>({group:group.id,palette:palettes[group.id==='continuous'?group.indexes.find(i=>palettes[i].colors.length===264):group.indexes[0]]}));
for(const {group,palette}of representatives)test(group+' / '+palette.originalName+': variety expands visible colors, stays stable and survives sorting',()=>{
 const colors=palette.colors,background=0,wood=colors.length-1,original=leafPaletteIndex(colors,wood,background);
 assert.deepEqual(leafPaletteChoices(colors,wood,background,0),[original]);
 const pools=[0,50,100].map(v=>leafPaletteChoices(colors,wood,background,v));assert(pools[2].length>pools[1].length);assert(pools[1].length>=pools[0].length);
 const eligible=colors.filter((color,i)=>i!==background&&[1,3,5].reduce((sum,j)=>sum+(parseInt(color.slice(j,j+2),16)-parseInt(colors[background].slice(j,j+2),16))**2,0)>=900);
 assert.deepEqual(new Set(pools[2].map(i=>colors[i].toLowerCase())),new Set(eligible.map(c=>c.toLowerCase())));
 const reversed=[...colors].reverse(),reversedChoices=leafPaletteChoices(reversed,colors.length-1-wood,colors.length-1-background,100),seen=new Set();
 for(let seed=1;seed<=1200;seed++)for(const side of [-1,1]){
  const ink=leafPaletteChoice(pools[2],seed,side);seen.add(colors[ink].toLowerCase());assert.equal(colors[ink],reversed[leafPaletteChoice(reversedChoices,seed,side)]);
 }
 assert(seen.size>1);
});
test('small/duplicate palettes have a visible fallback without inventing colors',()=>{
 for(const palette of [['#000000','#ffffff'],['#111111','#111111'],['#ffffff','#000000','#000000']]){
  const choices=leafPaletteChoices(palette,1,0,100);assert(choices.length>0);for(const ink of choices)assert(palette[ink]);
 }
});
test('leaf color variety defaults to zero, belongs only to E/F and round-trips with profile preferences',()=>{
 for(const mode of ['living-e','living-f']){
  assert.equal(validateTreeRules({...DEFAULT_TREE_LIVING_RULES,mode}).leafColorVariety,0);
  const prefs=updateTreePreferences(DEFAULT_TREE_RULES,{...DEFAULT_TREE_LIVING_RULES,mode,leafColorVariety:75});assert(!Object.hasOwn(prefs.living,'leafColorVariety'));assert(!Object.hasOwn(prefs.living,'leafColorVersion'));assert.equal(treeModeRules(prefs).leafColorVersion,1);assert.equal(treeModeRules(prefs).leafColorVariety,75);
  const settings=defaultWorkspaceSettings();settings.rules.tree=prefs;assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).rules.tree,prefs);
  for(const bad of [-1,101,1.5,'50'])assert.throws(()=>validateTreeRules({...DEFAULT_TREE_LIVING_RULES,mode,leafColorVariety:bad}));
 }
 assert.throws(()=>validateTreeRules({...DEFAULT_TREE_LIVING_RULES,leafColorVariety:50}));
});
test('attached colors stay fixed between frames and shedding retains each side’s aged color',()=>{
 const palette=representatives[0].palette.colors,n=151,node={x:70,y:50,px:70,py:50,parent:-1,ink:1},leaf={node:0,born:0,seed:4567};
 const living={version:13,clock:300,nodes:[node],leaves:[leaf],fallingLeaves:[],groundLeaves:[]};
 const render=()=>{const pixels=new Map();drawCyclingTreeLeaves(living,n,palette,100,0,(x,y,ink)=>pixels.set(y*n+x,ink),100);return pixels;};
 const first=render();assert(first.size>0);living.clock++;assert.deepEqual(render(),first);
 living.clock=treeLeafCycle(leaf,300).shedAt;const choices=leafPaletteChoices(palette,node.ink,0,100);updateTreeLeafCycle(living,n,100,palette,0,null,100);
 assert.equal(living.fallingLeaves.length,2);for(const [i,side]of [-1,1].entries())assert.equal(living.fallingLeaves[i].ink,agingTreeLeafInk(palette,leafPaletteChoice(choices,leaf.seed,side),node.ink,0,100));
});
for(const mode of ['living-e','living-f'])test(mode+': colorful mid-run snapshots preserve exact pixels, particles and RNG',()=>{
 const n=81,palette=representatives[0].palette.colors,brush={color:palette.at(-1),rainbow:false},rules={...DEFAULT_TREE_LIVING_RULES,mode,leafDensity:100,leafColorVariety:100,leafColorVersion:1};
 function advance(scene,count){let {state,board}=scene;for(let i=0;i<count;i++){const r=runTreeGeneration({n,currentPalette:palette,currentBoardState:board},state,rules,brush);state=r.nextTreeState;board=r.nextBoardState;}return {state,board};}
 const grown=advance({state:createTreeState(n,1234),board:Array.from({length:n*n},()=>({k:0,v:0,isGold:false}))},1800);assert(grown.state.living.leaves.length>0);
 const restored={board:structuredClone(grown.board),state:restoreTreeState(JSON.parse(JSON.stringify(grown.state)))};assert.deepEqual(advance(grown,80),advance(restored,80));
 for(const name of ['fallingLeaves','groundLeaves'])if(grown.state.living[name].length){const bad=structuredClone(grown.state);bad.living[name][0].colorVariety=101;assert.throws(()=>restoreTreeState(bad));}
});

for(const {group,palette:item}of representatives)test(group+': actual shedding and ground darkening retain varied colors',()=>{
 const palette=item.colors,n=151,clock=2000,living={version:13,clock,nodes:[],leaves:[],fallingLeaves:[],groundLeaves:[]};
 for(let i=0;i<64;i++){
  const seed=Math.imul(i+1,2654435761)>>>0,x=15+(i%12)*10,y=20+Math.floor(i/12)*10;
  living.nodes.push({x,y,px:x,py:y,parent:-1,order:1,base:.5,width:.5,ink:1});
  living.leaves.push({node:i,seed,born:clock-treeLeafCycle({seed,born:0},0).shedAt});
 }
 const legacy=structuredClone(living);updateTreeLeafCycle(legacy,n,100,palette,0,null,100,0);
 assert(new Set(legacy.fallingLeaves.map(v=>v.ink)).size<=2,'legacy recordings retain their old color convergence');
 assert(legacy.fallingLeaves.every(v=>v.colorVariety===undefined));
 updateTreeLeafCycle(living,n,100,palette,0,null,100,1);
 assert.equal(living.fallingLeaves.length,128);const aged=new Set(living.fallingLeaves.map(v=>v.ink));assert(aged.size>=5,'shed leaves must retain multiple aged shades');
 assert(living.fallingLeaves.every(v=>v.colorVariety===100));
 updateTreeGroundLeaves(living,n,leaf=>({x:leaf.x,y:n-1,angle:0}));assert.equal(living.groundLeaves.length,128);assert(living.groundLeaves.every(v=>v.colorVariety===100));
 const darker=new Set(living.groundLeaves.map(v=>darkGroundLeafInk(palette,v.ink,0,v.colorVariety)));assert(darker.size>=3,'decomposing leaves must not collapse into one ground shade');
 const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),light=c=>rgb(c).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
 for(const leaf of living.groundLeaves){const dark=darkGroundLeafInk(palette,leaf.ink,0,leaf.colorVariety);assert(light(palette[dark])<=light(palette[leaf.ink]));}
 living.clock+=700;const drawn=new Set();drawTreeGroundLeaves(living,n,palette,100,0,(x,y,ink)=>drawn.add(ink));assert(drawn.size>=3,'rendered ground leaves remain varied after darkening');
 const reversed=[...palette].reverse();for(const young of leafPaletteChoices(palette,1,0,100)){
  const aged=agingTreeLeafInk(palette,young,1,0,100),mapped=agingTreeLeafInk(reversed,palette.length-1-young,palette.length-2,palette.length-1,100);assert.equal(palette[aged],reversed[mapped]);
  assert.equal(palette[darkGroundLeafInk(palette,aged,0,100)],reversed[darkGroundLeafInk(reversed,palette.length-1-aged,palette.length-1,100)]);
 }
});

for(const [mode,digest]of [['living-e','b2d48f86a1eb20643de0a8957f6e6ca9d3754ecc704776c9377d5284d887b612'],['living-f','571573493d69da2d5edb74d844d1bd80843b094d1bcca02b7152f1d0753d0d3d']])test(mode+': pre-fix colorful recordings retain their exact pixels and particle state',()=>{
 const n=81,palette=['#101815','#9b6a45','#426b35','#86d669','#d3493f','#ffba44','#674ca0','#229bce'];
 let state=createTreeState(n,1234),board=Array.from({length:n*n},()=>({k:0,v:0,isGold:false}));
 for(let i=0;i<1800;i++){const r=runTreeGeneration({n,currentPalette:palette,currentBoardState:board},state,{...DEFAULT_TREE_LIVING_RULES,mode,leafDensity:100,leafColorVariety:100},{color:palette[1],rainbow:false});state=r.nextTreeState;board=r.nextBoardState;}
 assert.equal(createHash('sha256').update(JSON.stringify({state,board})).digest('hex'),digest);
});
