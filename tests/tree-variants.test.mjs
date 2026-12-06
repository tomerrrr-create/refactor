import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DEFAULT_TREE_LIVING_RULES,TREE_MODES,treeModeRules,selectTreePreferencesMode,updateTreePreferences,DEFAULT_TREE_RULES} from '../js/tree-settings.js';
import {createTreeState,runTreeGeneration,restoreTreeState} from '../js/simulations/tree.js';
import {compactTree} from '../js/simulations/tree-bending.js';
const palette=['#000000','#888888','#ffffff'],brush={color:'#ffffff',rainbow:false};
function scene(n=81,seed=1234){return {n,state:createTreeState(n,seed),board:Array.from({length:n*n},()=>({k:0,v:0,isGold:false}))};}
function advance(scene,rules,count){let {n,state,board}=scene;for(let i=0;i<count;i++){const next=runTreeGeneration({n,currentPalette:palette,currentBoardState:board},state,rules,brush);state=next.nextTreeState;board=next.nextBoardState;}return {n,state,board};}
for(const [mode,count,version,digest]of [
 ['living-a',800,4,'d633103c7ff4c4faba01b99db0bb784a036cdd670be696dd592ecf96935d5c56'],
 ['living',1600,5,'4e31a9278b62625c5d8271b61ba50e676a3881fa1b6c1c3f6313fb7421419492']
])test(mode+' exactly preserves the prior pixels, RNG and structure',()=>{
 const grown=advance(scene(),{...DEFAULT_TREE_LIVING_RULES,mode},count);
 assert.equal(grown.state.living.version,version);
 assert.equal(createHash('sha256').update(JSON.stringify({board:grown.board,state:grown.state})).digest('hex'),digest);
});
test('comparison modes share Living preferences, retain their selection and keep Classic separate',()=>{
 assert.deepEqual(TREE_MODES,['living-f','living-g','living-h','classic','living-e','living-d','living-c','living','living-a']);
 let prefs=updateTreePreferences(DEFAULT_TREE_RULES,{...DEFAULT_TREE_LIVING_RULES,mode:'living-c',bendingDelay:600});
 for(const mode of TREE_MODES.filter(mode=>mode!=='classic'&&mode!=='living-g'&&mode!=='living-h')){prefs=selectTreePreferencesMode(prefs,mode);assert.equal(treeModeRules(prefs).mode,mode);assert.equal(treeModeRules(prefs).bendingDelay,600);}
 assert.deepEqual(treeModeRules(prefs,'classic'),DEFAULT_TREE_RULES);
});
test('C keeps descendants connected, uses visible upward growth and resumes exactly from a checkpoint',()=>{
 const rules={...DEFAULT_TREE_LIVING_RULES,mode:'living-c',bending:80,bendingDelay:0};let grown=scene();let births=0;
 for(let i=0;i<1400;i++){
  const previous=grown.state;grown=advance(grown,rules,1);
  for(const tip of grown.state.tips){if(!tip.bud||tip.age!==1)continue;births++;const node=grown.state.living.nodes[tip.node],parent=previous.living.nodes[node.parent];
   assert(parent);assert(Math.sin(tip.angle+parent.bend)<0,'new shoot grows upward in the displayed frame');
   const site=grown.state.living.budSites.find(s=>s.born===grown.state.living.clock);assert.equal(site.node,node.parent);
  }
 }
 assert(births>5);
 for(const node of grown.state.living.nodes){const parent=grown.state.living.nodes[node.parent];if(parent)assert(Math.abs(Math.hypot(node.px-parent.px,node.py-parent.py)-Math.hypot(node.x-parent.x,node.y-parent.y))<1e-8,'displayed edges retain their attached lengths');}
 const restored={...structuredClone(grown),state:restoreTreeState(JSON.parse(JSON.stringify(grown.state)))};
 assert.deepEqual(advance(grown,rules,100),advance(restored,rules,100));
 const bad=structuredClone(grown.state);bad.living.budSites[0].node=bad.living.nodes.length;assert.throws(()=>restoreTreeState(bad));
});
test('C compaction retains attached recent birth sites and remaps their node references',()=>{
 const living={version:6,nodes:[],budSites:[{x:20,y:40,born:0,node:13}]};
 for(let i=0;i<8192;i++)living.nodes.push({x:20+i*.001,y:40,parent:i-1,root:0,order:i?1:0});
 const old=living.nodes[13];compactTree(living,[]);assert(living.nodes.length<5000);const node=living.nodes[living.budSites[0].node];assert.equal(node.x,old.x);assert.equal(node.y,old.y);
});

test('D keeps a leading axis with a smaller lateral branch and more remaining leader budget',async()=>{
 const {runTreeGrowth}=await import('../js/simulations/tree-growth.js');
 const n=81,base={x:40,y:60,angle:-Math.PI/2,age:20,width:4,budget:80,segment:12,remaining:.4,depth:0};
 const endings=new Set();
 for(const seed of [1234,3333,7777,9911]){
  const state={...createTreeState(n,seed),roots:1,tips:[{...base}]};
  runTreeGrowth({n,currentPalette:palette,currentBoardState:scene(n).board,treeRules:{...DEFAULT_TREE_RULES,branchChance:100},treeBrush:brush,growthStyle:'leader'},state);
  assert.equal(state.tips.length,2);const [leader,side]=state.tips;
  assert.equal(leader.depth,0);assert.equal(side.depth,1);assert(leader.width>side.width*1.4);
  assert(leader.budget>side.budget*1.5);assert(leader.budget<base.budget);assert(Math.abs(leader.angle-base.angle)<.1);
  endings.add(leader.segment);
 }
 assert(endings.size>1,'branch spacing varies with the recorded random state');
});
test('D resumes bent, renewed growth exactly and protects painted gold',()=>{
 const rules={...DEFAULT_TREE_LIVING_RULES,mode:'living-d',bendingDelay:0,bending:80};
 const initial=scene();initial.board[30*81+40]={k:1,v:1,isGold:true};
 const grown=advance(initial,rules,1300);assert.equal(grown.state.living.version,7);
 assert.equal(grown.state.living.phase,'renewal');assert(grown.state.living.nodes.some(node=>node.born>0));
 assert.deepEqual(grown.board[30*81+40],initial.board[30*81+40]);
 const restored={...structuredClone(grown),state:restoreTreeState(JSON.parse(JSON.stringify(grown.state)))};
 assert.deepEqual(advance(grown,rules,100),advance(restored,rules,100));
});

test('E preserves A foundation pixels and random sequence before renewal',()=>{
 let a=scene(),e=scene(),count=0;
 const rules={...DEFAULT_TREE_LIVING_RULES};
 do{a=advance(a,{...rules,mode:'living-a'},1);e=advance(e,{...rules,mode:'living-e'},1);
  assert.deepEqual(e.board,a.board);assert.equal(e.state.random,a.state.random);assert.deepEqual(e.state.tips,a.state.tips);count++;
 }while(a.state.living.phase!=='renewal'&&count<500);
 assert.equal(a.state.living.phase,'renewal');assert.equal(e.state.living.phase,'renewal');assert.equal(e.state.living.version,12);
});
test('E renews with A-sized shoots and restores exact bent continuation',()=>{
 const rules={...DEFAULT_TREE_LIVING_RULES,mode:'living-e'};const grown=advance(scene(),rules,2200);
 assert(grown.state.living.nodes.some(node=>node.born>0),'spatial filtering still permits renewal');
 const renewed=grown.state.living.nodes.filter(node=>node.born>0);
 assert(renewed.some(node=>node.base<1.15),'E does not impose B’s larger minimum shoot width');
 const restored={...structuredClone(grown),state:restoreTreeState(JSON.parse(JSON.stringify(grown.state)))};
 assert.deepEqual(advance(grown,rules,100),advance(restored,rules,100));
});
