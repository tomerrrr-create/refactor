import test from 'node:test';
import assert from 'node:assert/strict';
import {createTreeState,runTreeGeneration,restoreTreeState} from '../js/simulations/tree.js';
import {DEFAULT_TREE_LIVING_RULES} from '../js/tree-settings.js';
const palette=['#000000','#888888','#ffffff'],brush={color:'#ffffff',rainbow:false};
function scene(version){const n=81,state=createTreeState(n,1234);if(version===4)state.living={version:4,phase:'foundation',clock:0,thickenCursor:0,woodCursor:0,nodes:[],hasBent:false,palette:[...palette],owned:[],pinned:[]};return {n,state,board:Array.from({length:n*n},()=>({k:0,v:0,isGold:false}))};}
function advance(scene,count){let {n,state,board}=scene;for(let i=0;i<count;i++){const result=runTreeGeneration({n,currentBoardState:board,currentPalette:palette},state,DEFAULT_TREE_LIVING_RULES,brush);state=result.nextTreeState;board=result.nextBoardState;}return {n,state,board};}
function track(version){
 let current=scene(version);const shoots=[];
 for(let i=0;i<1600;i++){
  const before=current.state;current=advance(current,1);const state=current.state;
  if(!state.living.clock)continue;
  // Observe lineages through the ordinary tip spread; tags consume no RNG.
  for(const tip of state.tips){
   if(tip.age===1&&tip.lineage===undefined){tip.lineage=shoots.length;const node=state.living.nodes[tip.node],parent=state.living.nodes[node.parent];shoots.push({born:state.living.clock,x:parent.x,y:parent.y,parentOrder:parent.order,parentAge:state.living.clock-parent.born,maxAge:1});}
   if(tip.lineage!==undefined)shoots[tip.lineage].maxAge=Math.max(shoots[tip.lineage].maxAge,tip.age);
  }
  const active=new Set(state.tips.map(t=>t.lineage));
  for(const tip of before.tips){
   const shoot=shoots[tip.lineage];if(!shoot||shoot.ended||active.has(tip.lineage))continue;
   shoot.ended=true;shoot.thin=before.tips.filter(t=>t.lineage===tip.lineage).every(t=>t.width<.45);
  }
 }
 return {...current,shoots};
}
test('renewal develops fewer, longer shoots instead of terminating at the first thin fork',()=>{
 const old=track(4),grown=track(5),ended=grown.shoots.filter(s=>s.ended);
 const median=shoots=>{const lengths=shoots.filter(s=>s.ended).map(s=>s.maxAge*.8).sort((a,b)=>a-b);return lengths[Math.floor(lengths.length/2)];};
 assert(grown.shoots.length>=6,'renewal remains active');assert(grown.shoots.length<old.shoots.length,'spacing reduces repeated births');
 assert(median(grown.shoots)>median(old.shoots)*3,'new shoots establish substantially longer limbs');
 assert(old.shoots.some(s=>s.thin));assert(ended.every(s=>!s.thin),'viable forks do not immediately starve their daughters');
 assert(grown.shoots.some(s=>s.born>1000),'renewal continues after early sites are used');
 for(const shoot of grown.shoots){assert(shoot.parentOrder>0);assert(shoot.parentAge>=80);}
 for(let i=0;i<grown.shoots.length;i++)for(let j=i+1;j<grown.shoots.length;j++){
  const a=grown.shoots[i],b=grown.shoots[j];if(b.born-a.born<600)assert(Math.hypot(a.x-b.x,a.y-b.y)>=81*.055-1e-8,'recent sites remain spatially separated');
 }
 assert(grown.state.living.budSites.length<=64);
});
test('recent bud sites and growing shoots survive exact mid-run restoration without sharing history',()=>{
 const checkpoint=advance(scene(5),650),saved=JSON.parse(JSON.stringify(checkpoint));
 assert(checkpoint.state.living.budSites.length>0);
 const restored={...saved,state:restoreTreeState(saved.state)};
 assert.deepEqual(advance(checkpoint,200),advance(restored,200));
 assert.deepEqual(checkpoint,saved,'continuation leaves a checkpoint unchanged');
 for(const patch of [s=>s.living.budSites[0].x=-1,s=>s.living.budSites[0].born=s.living.clock+1]){const bad=structuredClone(checkpoint.state);patch(bad);assert.throws(()=>restoreTreeState(bad));}
 const bad=structuredClone(checkpoint.state);if(bad.tips.length){bad.tips[0].bud='yes';assert.throws(()=>restoreTreeState(bad));}
});
