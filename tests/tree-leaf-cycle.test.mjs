import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {treeLeafCycle,fallingTreeLeafPose,agingTreeLeafInk,updateTreeLeafCycle,drawCyclingTreeLeaves,MAX_FALLING_TREE_LEAVES} from '../js/simulations/tree-leaf-cycle.js';
import {createTreeLayer} from '../js/simulations/tree-bending.js';
import {createTreeState,restoreTreeState,runTreeGeneration} from '../js/simulations/tree.js';
import {DEFAULT_TREE_LIVING_RULES} from '../js/tree-settings.js';
const palette=['#101815','#9b6a45','#426b35','#86d669'],rules={...DEFAULT_TREE_LIVING_RULES,mode:'living-e'},brush={color:palette[1],rainbow:false};
const board=n=>Array.from({length:n*n},()=>({k:0,v:0,isGold:false}));
function scene(){return {n:81,state:createTreeState(81,1234),board:board(81)};}
function advance(s,count){let {n,state,board}=s;for(let i=0;i<count;i++){const result=runTreeGeneration({n,currentPalette:palette,currentBoardState:board},state,rules,brush);state=result.nextTreeState;board=result.nextBoardState;}return {n,state,board};}
function cluster(){return {version:10,clock:80,palette:[...palette],owned:[],pinned:[],leaves:[{node:1,born:80,seed:0}],fallingLeaves:[],nodes:[{x:10,y:20,px:10,py:20,width:1,base:1,parent:-1,order:0,ink:1},{x:10,y:12,px:10,py:12,width:.6,base:.6,parent:0,order:1,ink:1,born:0}]};}
test('independent clusters bud, mature, age, rest and bud again',()=>{
 const leaf={born:80,seed:0};
 assert.equal(treeLeafCycle(leaf,80).phase,'budding');assert.equal(treeLeafCycle(leaf,200).phase,'mature');
 assert.equal(treeLeafCycle(leaf,600).phase,'aging');assert.equal(treeLeafCycle(leaf,720).phase,'rest');
 assert.equal(treeLeafCycle(leaf,840).phase,'budding');assert.equal(treeLeafCycle(leaf,840).cycle,1);
 assert.notEqual(treeLeafCycle({...leaf,seed:12345},600).period,treeLeafCycle(leaf,600).period);
});
test('aging uses palette shades gradually; two-color palettes stay visible',()=>{
 assert.equal(agingTreeLeafInk(palette,3,1,0),1);
 assert.equal(agingTreeLeafInk(['#000000','#ffffff'],1,1,0),1);
 const living=cluster(),colors=clock=>{living.clock=clock;const inks=new Set();drawCyclingTreeLeaves(living,31,palette,100,0,(x,y,ink)=>inks.add(ink));return inks;};
 assert(colors(300).has(3));assert(!colors(300).has(1));assert(colors(719).has(1));assert.equal(colors(720).size,0);
});
test('falling leaves detach once, drift and tumble independently of their branch, then leave no residue',()=>{
 const n=31,living=cluster();living.clock=720;updateTreeLeafCycle(living,n,100,palette,0);
 assert.equal(living.fallingLeaves.length,2);const particle=structuredClone(living.fallingLeaves[0]);
 const initial=fallingTreeLeafPose(particle,n,720);assert.equal(initial.x,particle.x);assert.equal(initial.y,particle.y);
 const later=fallingTreeLeafPose(particle,n,740);assert(later.y>initial.y);assert.notEqual(later.angle,initial.angle);
 living.nodes[1].px+=10;assert.deepEqual(fallingTreeLeafPose(living.fallingLeaves[0],n,740),later);
 let cells=board(n);const render=()=>{const layer=createTreeLayer({n,currentPalette:palette,currentBoardState:cells},living);layer.erase();cells=layer.render((paint)=>drawCyclingTreeLeaves(living,n,palette,100,0,paint));layer.finish();};
 render();const early=new Set(cells.map((tile,i)=>tile.k!==0?i:-1).filter(i=>i>=0));living.clock=760;render();
 assert([...early].some(i=>cells[i].k===0),'moving leaves restore their old pixels');
 living.clock=1490;updateTreeLeafCycle(living,n,0,palette,0);assert.equal(living.fallingLeaves.length,0);
 assert(living.fallingLeaves.length<=MAX_FALLING_TREE_LEAVES);
});
test('falling colors remap when the palette is sorted',()=>{
 const living=cluster();living.fallingLeaves=[{ink:3}];
 createTreeLayer({n:31,currentPalette:[...palette].reverse(),currentBoardState:board(31)},living);
 assert.equal(living.fallingLeaves[0].ink,0);assert.equal(living.nodes[1].ink,2);
});
test('mid-fall snapshots clone particles and resume exact pixels, positions and lifecycle',()=>{
 const grown=advance(scene(),2200);assert.equal(grown.state.living.version,12);assert(grown.state.living.fallingLeaves.length>0);
 const restored=restoreTreeState(JSON.parse(JSON.stringify(grown.state)));assert.notEqual(restored.living.fallingLeaves,grown.state.living.fallingLeaves);assert.notEqual(restored.living.fallingLeaves[0],grown.state.living.fallingLeaves[0]);
 assert.deepEqual(advance({...structuredClone(grown),state:restored},100),advance(grown,100));
 for(const mutate of [s=>s.living.fallingLeaves[0].x=Infinity,s=>s.living.fallingLeaves[0].seed=-1,s=>s.living.fallingLeaves[0].shape=-1,s=>s.living.fallingLeaves[0].ink=500,s=>s.living.fallingLeaves[0].born=s.living.clock+1]){const bad=structuredClone(grown.state);mutate(bad);assert.throws(()=>restoreTreeState(bad));}
});
test('legacy runtime 9 keeps the exact static-foliage artwork and RNG baseline',()=>{
 let initial=advance(scene(),1);initial.state.living.version=9;delete initial.state.living.fallingLeaves;delete initial.state.living.groundLeaves;delete initial.state.living.seasonClock;delete initial.state.living.seasonLength;
 const grown=advance(initial,2199);
 assert.equal(createHash('sha256').update(JSON.stringify({board:grown.board,state:grown.state})).digest('hex'),'7a8eede21f8457fd001010d49a0e2a3b9cbd7b472a5df696483eafbc39b2d8be');
 assert.equal(grown.state.living.fallingLeaves,undefined);
});
