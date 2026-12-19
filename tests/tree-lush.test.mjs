import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_TREE_RULES,DEFAULT_TREE_LUSH_RULES,defaultTreeRulesForMode,treeModeRules,updateTreePreferences,validateTreePreferences,validateTreeRules} from '../js/tree-settings.js';
import {createTreeState,runTreeGeneration,restoreTreeState} from '../js/simulations/tree.js';
import {canopyLeafCycle,drawTreeCanopy,updateTreeCanopy,MAX_CANOPY_SITES,MAX_CANOPY_FALLING} from '../js/simulations/tree-canopy.js';
import {treeFruitCycle,drawTreeOrchard,updateTreeOrchard,MAX_TREE_FRUITS,MAX_FALLEN_TREE_FRUITS} from '../js/simulations/tree-orchard.js';
import {drawCyclingTreeLeaves} from '../js/simulations/tree-leaf-cycle.js';
import {seasonalLeafClock} from '../js/simulations/tree-seasons.js';
import {compactTree} from '../js/simulations/tree-bending.js';
import {defaultWorkspaceSettings,serializeWorkspaceSettings,deserializeWorkspaceSettings} from '../js/workspace-settings.js';
const palette=['#101815','#9b6a45','#426b35','#86d669','#ce3b55','#edce64','#aa69ca','#e5d9b8'],brush={color:palette[1],rainbow:false};
const rules=treeModeRules(DEFAULT_TREE_RULES,'living-g'),fRules=treeModeRules(DEFAULT_TREE_RULES,'living-f');
const fresh=(n=81,seed=1234)=>({n,state:createTreeState(n,seed),board:Array.from({length:n*n},()=>({k:0,v:0,isGold:false}))});
function advance(scene,count,tuning=rules,colors=palette){let {n,state,board}=scene;for(let i=0;i<count;i++){const r=runTreeGeneration({n,currentBoardState:board,currentPalette:colors},state,tuning,brush);state=r.nextTreeState;board=r.nextBoardState;}return {n,state,board};}
test('G has independent growth/canopy/fruit/seasons defaults and profile settings',()=>{
 let prefs=updateTreePreferences(DEFAULT_TREE_RULES,{...fRules,bending:80,leafDensity:20,leafColorVariety:5});const f=treeModeRules(prefs,'living-f');
 assert.deepEqual(defaultTreeRulesForMode('living-g'),DEFAULT_TREE_LUSH_RULES);assert.equal(rules.leafDensity,90);assert.equal(rules.leafColorVariety,100);assert.equal(rules.seasonsEnabled,true);assert.equal(rules.leafSize,145);assert.equal(rules.fruitDensity,55);
 prefs=updateTreePreferences(prefs,{...rules,trunkWidth:8,bendingDelay:900,leafDensity:75,fruitDensity:80});assert.deepEqual(treeModeRules(prefs,'living-f'),f);assert.equal(treeModeRules(prefs).fruitDensity,80);assert(!Object.hasOwn(prefs.lush,'mode'));assert(!Object.hasOwn(prefs.lush,'leafColorVersion'));assert(!Object.hasOwn(prefs.living,'fruitDensity'));
 const settings=defaultWorkspaceSettings();settings.rules.tree=prefs;assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).rules.tree,prefs);
 for(const value of [{leafSize:74},{leafSize:146},{fruitDensity:101},{flowerDensity:-1}])assert.throws(()=>validateTreeRules({...rules,...value}));
 assert.throws(()=>validateTreeRules({...fRules,fruitDensity:50}));assert.throws(()=>validateTreePreferences({...prefs,lush:{...prefs.lush,mode:'living-g'}}));
});
test('G preserves the beautiful F foundation exactly before foliage starts',()=>{
 let g=fresh(),f=fresh();do{g=advance(g,1);f=advance(f,1,{...fRules,trunkWidth:rules.trunkWidth});assert.deepEqual(g.board,f.board);assert.deepEqual(g.state.tips,f.state.tips);assert.equal(g.state.random,f.state.random);}while(g.state.living.phase!=='renewal');
 assert.equal(g.state.living.version,14);assert.deepEqual(g.state.living.fruits,[]);
});
test('G makes a full canopy with far more painted foliage than sparse F',()=>{
 const g=advance(fresh(),1200,{...rules,seasonsEnabled:false,flowerDensity:0,fruitDensity:0}),f=advance(fresh(),1200,fRules);
 const lush=new Set(),sparse=new Set();drawTreeCanopy(g.state.living,g.n,rules,palette,0,(x,y)=>lush.add(y*g.n+x));drawCyclingTreeLeaves(f.state.living,f.n,palette,35,0,(x,y)=>sparse.add(y*f.n+x));
 assert(lush.size>sparse.size*4);assert(lush.size>g.n*g.n*.1);assert(g.state.living.leaves.length>f.state.living.leaves.length);
});
test('G grows flowers/fruit, sheds and decomposes them, then renews after winter',()=>{
 let scene=fresh();const samples={};
 for(const target of [500,1800,2800,4200,5050,6500,8500]){scene=advance(scene,target-scene.state.steps);const l=scene.state.living;samples[target]={active:l.leaves.filter(leaf=>canopyLeafCycle(leaf,seasonalLeafClock(leaf,l.clock)).phase!=='rest').length,flowers:l.fruits.filter(f=>treeFruitCycle(f).phase==='flower').length,ripe:l.fruits.filter(f=>treeFruitCycle(f).phase==='ripe').length,fall:l.fallingLeaves.length,ground:l.groundLeaves.length,fallenFruit:l.fallenFruits.length,landed:l.fallenFruits.filter(f=>f.landedAt!==undefined).length,cycles:Math.max(0,...l.fruits.map(f=>f.cycle))};assert(l.leaves.length<=MAX_CANOPY_SITES);assert(l.fallingLeaves.length<=MAX_CANOPY_FALLING);assert(l.fruits.length<=MAX_TREE_FRUITS);assert(l.fallenFruits.length<=MAX_FALLEN_TREE_FRUITS);}
 assert(samples[500].flowers>0);assert(samples[1800].ripe>0);assert(samples[2800].fall>0);assert(samples[2800].landed>0);assert(samples[4200].active<samples[1800].active*.4);assert(samples[5050].active>samples[4200].active);assert(samples[6500].ripe>0);assert(samples[8500].cycles>=1);
});
test('G snapshots clone every new state, protect marks, sort colors and continue exactly',()=>{
 const grown=advance(fresh(),2800),copy=restoreTreeState(JSON.parse(JSON.stringify(grown.state)));
 assert(grown.state.living.fallenFruits.length>0);assert.notEqual(copy.living.fruits[0],grown.state.living.fruits[0]);assert.notEqual(copy.living.fallenFruits[0],grown.state.living.fallenFruits[0]);
 assert.deepEqual(advance({...structuredClone(grown),state:copy},60),advance(grown,60));
 const reversed=[...palette].reverse(),sorted={...structuredClone(grown),board:grown.board.map(t=>({...t,k:palette.length-1-t.k,v:palette.length-1-t.v}))},a=advance(grown,1),b=advance(sorted,1,rules,reversed);assert.deepEqual(a.board.map(t=>palette[t.k]),b.board.map(t=>reversed[t.k]));
 const marked=structuredClone(grown),at=marked.board.findIndex(t=>t.k!==0);marked.board[at]={k:4,v:4,isGold:true};marked.state.living.pinned.push(at);assert.deepEqual(advance(marked,60).board[at],marked.board[at]);
 for(const mutate of [s=>s.living.fruits[0].node=99999,s=>s.living.fruits[0].age=NaN,s=>s.living.fallenFruits[0].ink=999,s=>s.living.canopyCursor=-1,s=>s.living.fallingLeaves[0].scale=5]){const bad=structuredClone(grown.state);mutate(bad);assert.throws(()=>restoreTreeState(bad));}
});
test('G compaction keeps reproductive attachments connected to their canopy sites',()=>{
 const living={version:14,nodes:[],budSites:[],leaves:[{node:13,born:0,seed:1}],fruits:[{node:13,born:0,seed:1,age:1,cycle:0}]};for(let i=0;i<8192;i++)living.nodes.push({x:20+i*.001,y:40,parent:i-1,root:0,order:i?1:0});const x=living.nodes[13].x;compactTree(living,[]);assert(living.nodes.length<5000);assert.equal(living.fruits[0].node,living.leaves[0].node);assert.equal(living.nodes[living.fruits[0].node].x,x);
});

const warn=console.warn;let palettes,groups;try{console.warn=()=>{};({PALETTES:palettes,PALETTE_GROUPS:groups}=await import('../js/constants.js'));}finally{console.warn=warn;}
for(const group of groups)test('G canopy/fruit colors and litter use real '+group.id+' palette',()=>{
 const colors=palettes[group.id==='continuous'?group.indexes.find(i=>palettes[i].colors.length===264):group.indexes[0]].colors,n=151;
 const living={version:14,clock:2000,canopyCursor:0,nodes:[],leaves:[],fallingLeaves:[],groundLeaves:[],fruits:[],fallenFruits:[]};
 for(let i=0;i<64;i++){const seed=Math.imul(i+1,2654435761)>>>0,x=12+i%12*10,y=20+Math.floor(i/12)*15;living.nodes.push({x,y,px:x,py:y,parent:-1,order:1,base:.5,width:.5,ink:colors.length-1,born:0});living.leaves.push({node:i,seed,born:1500});living.fruits.push({node:i,seed,born:1500,age:500,cycle:0});}
 const paint=()=>{const seen=new Set();const pixel=(x,y,ink)=>{assert(Number.isInteger(ink)&&ink>=0&&ink<colors.length);seen.add(ink);};drawTreeCanopy(living,n,rules,colors,0,pixel);drawTreeOrchard(living,n,rules,colors,0,pixel);return seen;};assert(paint().size>=5);
 for(const leaf of living.leaves)leaf.born=living.clock-canopyLeafCycle({...leaf,born:0},0).shedAt;
 for(const fruit of living.fruits)fruit.age=treeFruitCycle(fruit).drop-.5;
 const controls={...rules,leafDensity:100,fruitDensity:100};updateTreeCanopy(living,n,controls,colors,0,null);updateTreeOrchard(living,n,controls,colors,0,null);assert(living.fallingLeaves.length>100);assert.equal(living.fallenFruits.length,64);assert(new Set(living.fallingLeaves.map(leaf=>leaf.ink)).size>=5);
 living.clock+=200;updateTreeCanopy(living,n,controls,colors,0,null);updateTreeOrchard(living,n,controls,colors,0,null);assert(living.groundLeaves.length>0);assert(living.fallenFruits.every(f=>f.landedAt!==undefined));paint();
});
