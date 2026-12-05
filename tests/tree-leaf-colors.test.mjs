import test from 'node:test';
import assert from 'node:assert/strict';
import {leafPaletteChoices,leafPaletteChoice,leafPaletteIndex} from '../js/simulations/tree-leaves.js';
import {drawCyclingTreeLeaves,updateTreeLeafCycle,treeLeafCycle,agingTreeLeafInk} from '../js/simulations/tree-leaf-cycle.js';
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
  const prefs=updateTreePreferences(DEFAULT_TREE_RULES,{...DEFAULT_TREE_LIVING_RULES,mode,leafColorVariety:75});assert(!Object.hasOwn(prefs.living,'leafColorVariety'));assert.equal(treeModeRules(prefs).leafColorVariety,75);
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
 assert.equal(living.fallingLeaves.length,2);for(const [i,side]of [-1,1].entries())assert.equal(living.fallingLeaves[i].ink,agingTreeLeafInk(palette,leafPaletteChoice(choices,leaf.seed,side),node.ink,0));
});
for(const mode of ['living-e','living-f'])test(mode+': colorful mid-run snapshots preserve exact pixels, particles and RNG',()=>{
 const n=81,palette=representatives[0].palette.colors,brush={color:palette.at(-1),rainbow:false},rules={...DEFAULT_TREE_LIVING_RULES,mode,leafDensity:100,leafColorVariety:100};
 function advance(scene,count){let {state,board}=scene;for(let i=0;i<count;i++){const r=runTreeGeneration({n,currentPalette:palette,currentBoardState:board},state,rules,brush);state=r.nextTreeState;board=r.nextBoardState;}return {state,board};}
 const grown=advance({state:createTreeState(n,1234),board:Array.from({length:n*n},()=>({k:0,v:0,isGold:false}))},1800);assert(grown.state.living.leaves.length>0);
 const restored={board:structuredClone(grown.board),state:restoreTreeState(JSON.parse(JSON.stringify(grown.state)))};assert.deepEqual(advance(grown,80),advance(restored,80));
});
