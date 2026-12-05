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
 assert.deepEqual(TREE_MODES,['living-a','living','living-c','classic']);
 let prefs=updateTreePreferences(DEFAULT_TREE_RULES,{...DEFAULT_TREE_LIVING_RULES,mode:'living-c',bendingDelay:600});
 for(const mode of TREE_MODES.slice(0,3)){prefs=selectTreePreferencesMode(prefs,mode);assert.equal(treeModeRules(prefs).mode,mode);assert.equal(treeModeRules(prefs).bendingDelay,600);}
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
