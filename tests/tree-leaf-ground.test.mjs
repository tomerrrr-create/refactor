import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {MAX_GROUND_TREE_LEAVES,groundTreeLeafState,groundTreeLeafPose,updateTreeGroundLeaves,drawTreeGroundLeaves,darkGroundLeafInk} from '../js/simulations/tree-leaf-ground.js';
import {createTreeLayer} from '../js/simulations/tree-bending.js';
import {createTreeState,restoreTreeState,runTreeGeneration} from '../js/simulations/tree.js';
import {DEFAULT_TREE_LIVING_RULES} from '../js/tree-settings.js';
const palette=['#101815','#9b6a45','#426b35','#86d669'],rules={...DEFAULT_TREE_LIVING_RULES,mode:'living-e'},brush={color:palette[1],rainbow:false};
const board=n=>Array.from({length:n*n},()=>({k:0,v:0,isGold:false}));
const particle=(seed=0)=>({x:10,y:79,angle:.8,born:0,seed,shape:0,ink:1});
function scene(){return {n:81,state:createTreeState(81,1234),board:board(81)};}
function advance(s,count){let {n,state,board}=s;for(let i=0;i<count;i++){const r=runTreeGeneration({n,currentPalette:palette,currentBoardState:board},state,rules,brush);state=r.nextTreeState;board=r.nextBoardState;}return {n,state,board};}
test('fallen leaves land once, settle flat and remain near the floor',()=>{
 const living={clock:100,groundLeaves:[],fallingLeaves:[particle()]};
 updateTreeGroundLeaves(living,81,leaf=>({x:leaf.x,y:leaf.y,angle:leaf.angle}));
 assert.equal(living.fallingLeaves.length,0);assert.equal(living.groundLeaves.length,1);
 const leaf=living.groundLeaves[0];assert.equal(leaf.born,100);
 const initial=groundTreeLeafPose(leaf,81,100),rest=groundTreeLeafPose(leaf,81,140);
 assert(Math.abs(Math.sin(rest.angle))<.11);assert.notEqual(rest.angle,initial.angle);
 assert.deepEqual(rest,groundTreeLeafPose(leaf,81,500));
 assert(leaf.y>=81-1-Math.max(.6,81*.012)-.3);assert(leaf.y<81);
});
test('ground layer stays shallow and bounded, then ages away',()=>{
 const living={clock:100,groundLeaves:[],fallingLeaves:Array.from({length:320},(_,seed)=>({...particle(seed),x:seed%81}))};
 updateTreeGroundLeaves(living,81,leaf=>({x:leaf.x,y:leaf.y,angle:leaf.angle}));
 assert(living.groundLeaves.length<=MAX_GROUND_TREE_LEAVES);assert(living.groundLeaves.length<=81);
 assert(living.groundLeaves.every(leaf=>leaf.y>=80-Math.max(.6,81*.012)-.3));
 const leaf=living.groundLeaves[0];assert.equal(groundTreeLeafState(leaf,leaf.born).fade,0);assert.equal(groundTreeLeafState(leaf,leaf.born+2000).fade,1);
 living.clock=3000;updateTreeGroundLeaves(living,81,()=>{throw Error('no airborne leaves remain');});assert.equal(living.groundLeaves.length,0);
});
test('ground color darkens using the palette and follows sorting',()=>{
 assert.equal(darkGroundLeafInk(palette,1,0),2);
 const reversed=[...palette].reverse();assert.equal(reversed[darkGroundLeafInk(reversed,2,3)],palette[2]);
 const living={version:11,nodes:[],owned:[],pinned:[],palette:[...palette],fallingLeaves:[],groundLeaves:[{...particle(),y:79,ink:3}]};
 createTreeLayer({n:81,currentPalette:reversed,currentBoardState:board(81)},living);assert.equal(living.groundLeaves[0].ink,0);
});
test('decomposing ground leaves reveal the underlay without covering wood, gold or brush marks',()=>{
 const n=81,living={version:11,clock:200,nodes:[{px:40,py:80,width:10,ink:1,parent:-1}],owned:[],pinned:[],palette:[...palette],fallingLeaves:[],groundLeaves:[...([10,20,30,40].map((x,seed)=>({...particle(seed),x,y:79,born:100,shape:30,ink:3})))]};let cells=board(n);
 const render=()=>{const layer=createTreeLayer({n,currentPalette:palette,currentBoardState:cells},living);layer.erase();cells=layer.render(paint=>drawTreeGroundLeaves(living,n,palette,100,0,paint));layer.finish();};
 render();assert.equal(cells[80*n+40].k,1);const green=cells.flatMap((t,i)=>t.k===3?[i]:[]);assert(green.length>1);
 const gold=green[0],pinned=green.at(-1);cells[gold]={k:2,v:2,isGold:true};cells[pinned]={k:2,v:2,isGold:false};living.pinned.push(pinned);
 living.clock=2000;updateTreeGroundLeaves(living,n,()=>null);render();assert.equal(cells[gold].k,2);assert.equal(cells[pinned].k,2);assert(!cells.some(t=>t.k===3));assert(green.some(i=>cells[i].k===0));
});
test('ground checkpoints clone and resume exact decay, leaf motion and pixels',()=>{
 const grown=advance(scene(),2400);assert.equal(grown.state.living.version,12);assert(grown.state.living.groundLeaves.length>0);
 const restored=restoreTreeState(JSON.parse(JSON.stringify(grown.state)));assert.notEqual(restored.living.groundLeaves,grown.state.living.groundLeaves);assert.notEqual(restored.living.groundLeaves[0],grown.state.living.groundLeaves[0]);
 assert.deepEqual(advance({...structuredClone(grown),state:restored},120),advance(grown,120));
 for(const mutate of [s=>s.living.groundLeaves[0].x=-1,s=>s.living.groundLeaves[0].y=81,s=>s.living.groundLeaves[0].ink=99,s=>s.living.groundLeaves[0].angle=Infinity,s=>s.living.groundLeaves[0].born=s.living.clock+1]){const bad=structuredClone(grown.state);mutate(bad);assert.throws(()=>restoreTreeState(bad));}
});
test('legacy runtime 10 keeps its exact falling-leaf artwork and does not gain a ground layer',()=>{
 const initial=advance(scene(),1);initial.state.living.version=10;delete initial.state.living.groundLeaves;delete initial.state.living.seasonClock;delete initial.state.living.seasonLength;
 const grown=advance(initial,2199);assert.equal(grown.state.living.groundLeaves,undefined);
 assert.equal(createHash('sha256').update(JSON.stringify({board:grown.board,state:grown.state})).digest('hex'),'1faf58fd2ce05369b18e176038d995b13b5a3501ee264a491dea7ef56e1061af');
});
